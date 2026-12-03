import { createAuditLog } from "@/lib/audit";
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth/session";

// POST: Record a credit repayment
export async function POST(request: Request) {
  const allowed = await checkPermission("repayments:create");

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

    const credit_id = body.credit_id;
    const amount = Number(body.amount);
    const payment_method = body.payment_method || "cash";
    const idempotency_key = body.idempotency_key;

    if (
      !credit_id ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !idempotency_key ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idempotency_key)
    ) {
      return NextResponse.json(
        { success: false, message: "Please provide valid repayment information." },
        { status: 400 }
      );
    }

    if (!["cash", "bank_transfer", "mobile_money"].includes(payment_method)) {
      return NextResponse.json(
        { success: false, message: "Invalid payment method." },
        { status: 400 }
      );
    }

    const amountCents = Math.round(amount * 100);

    if (amountCents <= 0 || Math.abs(amount * 100 - amountCents) > 0.000001) {
      return NextResponse.json(
        { success: false, message: "Repayment must have no more than two decimal places." },
        { status: 400 }
      );
    }

    await client.query("BEGIN");

    // Prevent the same request from being processed twice.
    const duplicate = await client.query(
      `SELECT id, reference
       FROM financial_transactions
       WHERE idempotency_key = $1`,
      [idempotency_key]
    );

    if (duplicate.rows.length > 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        {
          success: false,
          message: "This repayment has already been submitted.",
          reference: duplicate.rows[0].reference,
        },
        { status: 409 }
      );
    }

    // Lock the credit account while processing repayment.
    const creditResult = await client.query(
      `SELECT id, customer_id, status
       FROM credit_accounts
       WHERE id = $1
       FOR UPDATE`,
      [credit_id]
    );

    if (creditResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "Credit account not found." },
        { status: 404 }
      );
    }

    const credit = creditResult.rows[0];

    if (credit.status !== "active") {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "This credit account is not active." },
        { status: 400 }
      );
    }

    // Lock all unpaid installments, oldest first.
    const scheduleResult = await client.query(
      `SELECT id, installment_no, due_date,
              principal_due, interest_due, amount_paid
       FROM credit_schedule
       WHERE credit_id = $1
         AND amount_paid < principal_due + interest_due
       ORDER BY due_date ASC, installment_no ASC
       FOR UPDATE`,
      [credit_id]
    );

    const schedules = scheduleResult.rows;

    const outstandingCents = schedules.reduce(
      (total: number, item: any) =>
        total +
        Math.max(
          0,
          Math.round(
            (Number(item.principal_due) +
              Number(item.interest_due) -
              Number(item.amount_paid)) * 100
          )
        ),
      0
    );

    if (outstandingCents === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "This credit account is already fully repaid." },
        { status: 400 }
      );
    }

    if (amountCents > outstandingCents) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        {
          success: false,
          message: "Repayment cannot exceed the outstanding balance.",
          outstanding_balance: outstandingCents / 100,
        },
        { status: 400 }
      );
    }

    const transactionId = randomUUID();
    const reference = `RP-${randomUUID().slice(0, 8).toUpperCase()}`;

    // Record the repayment transaction.
    await client.query(
      `INSERT INTO financial_transactions (
        id,
        reference,
        transaction_type,
        amount,
        currency,
        customer_id,
        status,
        payment_method,
        description,
        idempotency_key,
        created_at,
        posted_at
      )
      VALUES (
        $1, $2, 'repayment', $3, 'ETB', $4,
        'posted', $5, $6, $7, NOW(), NOW()
      )`,
      [
        transactionId,
        reference,
        amountCents / 100,
        credit.customer_id,
        payment_method,
        `Credit repayment for ${credit_id}`,
        idempotency_key,
      ]
    );

    let remainingCents = amountCents;
    const allocations = [];

    // Allocate the repayment to the oldest unpaid installments.
    for (const item of schedules) {
      if (remainingCents <= 0) break;

      const installmentTotalCents = Math.round(
        (Number(item.principal_due) + Number(item.interest_due)) * 100
      );

      const alreadyPaidCents = Math.round(
        Number(item.amount_paid) * 100
      );

      const installmentBalanceCents = Math.max(
        0,
        installmentTotalCents - alreadyPaidCents
      );

      const allocatedCents = Math.min(
        remainingCents,
        installmentBalanceCents
      );

      const newPaidCents = alreadyPaidCents + allocatedCents;

      const newStatus =
        newPaidCents >= installmentTotalCents
          ? "paid"
          : "partial";

      await client.query(
        `UPDATE credit_schedule
         SET amount_paid = $1,
             status = $2
         WHERE id = $3`,
        [
          newPaidCents / 100,
          newStatus,
          item.id,
        ]
      );

      await client.query(
        `INSERT INTO credit_repayment_allocations (
          id,
          transaction_id,
          schedule_id,
          amount
        )
        VALUES ($1, $2, $3, $4)`,
        [
          randomUUID(),
          transactionId,
          item.id,
          allocatedCents / 100,
        ]
      );

      allocations.push({
        installment_no: item.installment_no,
        amount: allocatedCents / 100,
        status: newStatus,
      });

      remainingCents -= allocatedCents;
    }

    if (outstandingCents - amountCents === 0) {
  await client.query(
    `UPDATE credit_accounts
     SET status = 'completed'
     WHERE id = $1`,
    [credit_id]
  );
}

await client.query("COMMIT");

await createAuditLog({
  action: "REPAYMENT",
  entityType: "repayment",
  entityId: transactionId,
  description: `Credit repayment: ${amountCents / 100} ETB, reference ${reference}`,
});

    return NextResponse.json(
      {
        success: true,
        message: "Repayment recorded successfully.",
        reference,
        amount_paid: amountCents / 100,
        remaining_balance: (outstandingCents - amountCents) / 100,
        allocations,
      },
      { status: 201 }
    );
  } catch (error: any) {
    await client.query("ROLLBACK");

    console.error("Repayment error:", error);

    if (error.code === "23505") {
      return NextResponse.json(
        { success: false, message: "This repayment may already have been recorded." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Unable to record repayment." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}

// GET: Retrieve repayment schedule and payment history
export async function GET(request: Request) {
  const allowed = await checkPermission("repayments:view");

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
    const { searchParams } = new URL(request.url);
    const credit_id = searchParams.get("credit_id");

    if (
      !credit_id ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(credit_id)
    ) {
      return NextResponse.json(
        { success: false, message: "A valid credit account ID is required." },
        { status: 400 }
      );
    }

    // Retrieve installment schedule
    const scheduleResult = await pool.query(
  `SELECT
    installment_no,
    TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date,
    principal_due,
    interest_due,
    amount_paid,
    status
   FROM credit_schedule
   WHERE credit_id = $1
   ORDER BY installment_no ASC`,
  [credit_id]
);

    // Retrieve repayment transaction history
    const historyResult = await pool.query(
      `SELECT
        ft.reference,
        ft.amount,
        ft.payment_method,
        ft.created_at,
        ft.description
       FROM financial_transactions ft
       JOIN credit_repayment_allocations cra
         ON cra.transaction_id = ft.id
       JOIN credit_schedule cs
         ON cs.id = cra.schedule_id
       WHERE cs.credit_id = $1
         AND ft.transaction_type = 'repayment'
         AND ft.status = 'posted'
       GROUP BY
         ft.id,
         ft.reference,
         ft.amount,
         ft.payment_method,
         ft.created_at,
         ft.description
       ORDER BY ft.created_at DESC`,
      [credit_id]
    );

    return NextResponse.json({
      success: true,
      schedule: scheduleResult.rows,
      history: historyResult.rows,
    });
  } catch (error) {
    console.error("Repayment retrieval error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to retrieve repayment details.",
      },
      { status: 500 }
    );
  }
}
