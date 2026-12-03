import { createAuditLog } from "@/lib/audit";
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth/session";

// GET: Retrieve all credit accounts
export async function GET() {
  const allowed = await checkPermission("credit:view");

  if (!allowed) {
    return NextResponse.json(
      {
        success: false,
        message: "You do not have permission to perform this action.",
      },
      { status: 403 }
    );
  }
  try {
const result = await pool.query(`
  SELECT
    ca.id,
    ca.credit_code,
    ca.customer_id,
    ca.principal,
    ca.interest_rate,
    ca.interest_method,
    ca.term_months,
    TO_CHAR(ca.issued_on, 'YYYY-MM-DD') AS issued_on,
    TO_CHAR(ca.maturity_date, 'YYYY-MM-DD') AS maturity_date,
    ca.status,
    ca.created_by,
    ca.created_at,
    c.first_name,
    c.middle_name,
    c.last_name,
    c.phone
  FROM credit_accounts ca
  JOIN customers c ON c.id = ca.customer_id
  ORDER BY ca.created_at DESC
`);

    return NextResponse.json({
      success: true,
      credits: result.rows,
    });
  } catch (error) {
    console.error("Credit retrieval error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to retrieve credit records." },
      { status: 500 }
    );
  }
}

// POST: Create a credit account and repayment schedule
export async function POST(request: Request) {
  const allowed = await checkPermission("credit:manage");

  if (!allowed) {
    return NextResponse.json(
      {
        success: false,
        message: "You do not have permission to perform this action.",
      },
      { status: 403 }
    );
  }
  const client = await pool.connect();

  try {
    const body = await request.json();

    const customer_id = body.customer_id;
    const principal = Number(body.principal);
    const interest_rate = Number(body.interest_rate);
    const term_months = Number(body.term_months);
    const interest_method = body.interest_method;
    const issued_on = body.issued_on;

    if (
      !customer_id ||
      !Number.isFinite(principal) ||
      principal <= 0 ||
      !Number.isFinite(interest_rate) ||
      interest_rate < 0 ||
      !Number.isInteger(term_months) ||
      term_months < 1 ||
      term_months > 600 ||
      !["flat", "reducing"].includes(interest_method) ||
      !issued_on ||
      !/^\d{4}-\d{2}-\d{2}$/.test(issued_on)
    ) {
      return NextResponse.json(
        { success: false, message: "Please provide valid loan information." },
        { status: 400 }
      );
    }

    const validDate = new Date(`${issued_on}T00:00:00Z`);

    if (
      Number.isNaN(validDate.getTime()) ||
      validDate.toISOString().slice(0, 10) !== issued_on
    ) {
      return NextResponse.json(
        { success: false, message: "Please provide a valid issue date." },
        { status: 400 }
      );
    }

    await client.query("BEGIN");

    const customer = await client.query(
      "SELECT id FROM customers WHERE id = $1 AND status = 'active' FOR UPDATE",
      [customer_id]
    );

    if (customer.rows.length === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "Active customer not found." },
        { status: 404 }
      );
    }

    const credit_code = `CR-${randomUUID().slice(0, 8).toUpperCase()}`;

    const monthlyRate = interest_rate / 100 / 12;
    const monthlyPrincipal = principal / term_months;

    let monthlyPayment = 0;

    if (interest_method === "flat") {
      const totalInterest =
        principal * (interest_rate / 100) * (term_months / 12);

      monthlyPayment =
        (principal + totalInterest) / term_months;
    } else if (monthlyRate === 0) {
      monthlyPayment = principal / term_months;
    } else {
      monthlyPayment =
        (principal * monthlyRate) /
        (1 - Math.pow(1 + monthlyRate, -term_months));
    }

    const issueDateForMaturity = new Date(`${issued_on}T00:00:00Z`);

const maturityMonth = issueDateForMaturity.getUTCMonth() + term_months;
const maturityYear =
  issueDateForMaturity.getUTCFullYear() +
  Math.floor(maturityMonth / 12);

const normalizedMaturityMonth = maturityMonth % 12;

const lastDayOfMaturityMonth = new Date(
  Date.UTC(maturityYear, normalizedMaturityMonth + 1, 0)
).getUTCDate();

const maturity = new Date(
  Date.UTC(
    maturityYear,
    normalizedMaturityMonth,
    Math.min(
      issueDateForMaturity.getUTCDate(),
      lastDayOfMaturityMonth
    )
  )
);

const maturity_date = maturity.toISOString().slice(0, 10);

    const creditResult = await client.query(
      `INSERT INTO credit_accounts (
        credit_code,
        customer_id,
        principal,
        interest_rate,
        interest_method,
        term_months,
        issued_on,
        maturity_date,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active')
      RETURNING *`,
      [
        credit_code,
        customer_id,
        principal,
        interest_rate,
        interest_method,
        term_months,
        issued_on,
        maturity_date,
      ]
    );

    const credit = creditResult.rows[0];

    let remainingPrincipal = principal;
    let remainingTotal = principal;

    for (let i = 1; i <= term_months; i++) {
      let principalDue: number;
      let interestDue: number;

      if (interest_method === "flat") {
        principalDue = monthlyPrincipal;
        interestDue =
          (principal * (interest_rate / 100) / 12);
      } else {
        interestDue = remainingPrincipal * monthlyRate;
        principalDue = monthlyPayment - interestDue;
      }

      if (i === term_months) {
        principalDue = remainingPrincipal;
      }

      principalDue = Number(principalDue.toFixed(2));
      interestDue = Number(interestDue.toFixed(2));

      remainingPrincipal = Number(
        (remainingPrincipal - principalDue).toFixed(2)
      );

      remainingTotal = Number(
        (remainingTotal - principalDue).toFixed(2)
      );

     const issueDate = new Date(`${issued_on}T00:00:00Z`);

const targetMonth = issueDate.getUTCMonth() + i;
const targetYear =
  issueDate.getUTCFullYear() + Math.floor(targetMonth / 12);

const normalizedMonth = targetMonth % 12;

const lastDayOfMonth = new Date(
  Date.UTC(targetYear, normalizedMonth + 1, 0)
).getUTCDate();

const dueDate = new Date(
  Date.UTC(
    targetYear,
    normalizedMonth,
    Math.min(issueDate.getUTCDate(), lastDayOfMonth)
  )
);

      await client.query(
        `INSERT INTO credit_schedule (
          credit_id,
          installment_no,
          due_date,
          principal_due,
          interest_due,
          amount_paid,
          status
        )
        VALUES ($1, $2, $3, $4, $5, 0, 'pending')`,
        [
          credit.id,
          i,
          dueDate.toISOString().slice(0, 10),
          principalDue,
          interestDue,
        ]
      );
    }

    await client.query("COMMIT");
await createAuditLog({
  action: "CREATE",
  entityType: "credit",
  entityId: credit.id,
  description: `Credit issued: ${credit.credit_code}, principal ${Number(credit.principal).toFixed(2)} ETB`,
});
    return NextResponse.json(
      {
        success: true,
        message: "Credit account created successfully.",
        credit,
        monthly_payment: Number(monthlyPayment.toFixed(2)),
      },
      { status: 201 }
    );
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Credit creation error:", error);

    return NextResponse.json(
      { success: false, message: "Credit account creation failed." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
