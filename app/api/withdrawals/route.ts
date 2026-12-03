import { createAuditLog } from "@/lib/audit";
import { checkPermission } from "@/lib/auth/session";
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import pool from "@/lib/db";

export async function POST(request: Request) {
  const allowed = await checkPermission("withdrawals:create");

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
  let transactionStarted = false;

  try {
    const body = await request.json();

    const account_id = body.account_id;
    const amount = Number(body.amount);
    const payment_method = body.payment_method;
    const description = body.description || "Customer withdrawal";

    if (
      !account_id ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(String(body.amount)) ||
      !["cash", "bank_transfer", "mobile_money"].includes(payment_method)
    ) {
      return NextResponse.json(
        { success: false, message: "Please provide valid withdrawal details." },
        { status: 400 }
      );
    }

    await client.query("BEGIN");
    transactionStarted = true;

    // Lock the account to prevent simultaneous withdrawals.
    const accountResult = await client.query(
      `SELECT id, customer_id, currency, status
       FROM accounts
       WHERE id = $1
       FOR UPDATE`,
      [account_id]
    );

    if (accountResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        { success: false, message: "Account not found." },
        { status: 404 }
      );
    }

    const account = accountResult.rows[0];

    if (account.status !== "active") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        { success: false, message: "This account is not active." },
        { status: 400 }
      );
    }

    // Calculate the account balance from posted transactions.
    const balanceResult = await client.query(
      `SELECT
        COALESCE(
          SUM(
            CASE
              WHEN transaction_type = 'deposit' THEN amount
              WHEN transaction_type = 'withdrawal' THEN -amount
              ELSE 0
            END
          ), 0
        ) AS balance
       FROM financial_transactions
       WHERE account_id = $1
         AND status = 'posted'
         AND transaction_type IN ('deposit', 'withdrawal')`,
      [account_id]
    );

    const balance = Number(balanceResult.rows[0].balance);

    if (amount > balance) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        {
          success: false,
          message: `Insufficient balance. Available balance: ${balance.toFixed(2)} ETB.`,
        },
        { status: 400 }
      );
    }

    const reference = `WD-${randomUUID()
      .slice(0, 8)
      .toUpperCase()}`;

    const idempotencyKey = randomUUID();

    const result = await client.query(
      `INSERT INTO financial_transactions (
        reference,
        transaction_type,
        amount,
        currency,
        customer_id,
        account_id,
        status,
        payment_method,
        description,
        idempotency_key,
        posted_at
      )
      VALUES ($1, 'withdrawal', $2, $3, $4, $5, 'posted', $6, $7, $8, NOW())
      RETURNING id, reference, amount, currency, status, created_at`,
      [
        reference,
        amount,
        account.currency,
        account.customer_id,
        account.id,
        payment_method,
        description,
        idempotencyKey,
      ]
    );

    const remainingBalance = balance - amount;

    await client.query("COMMIT");
    transactionStarted = false;

    await createAuditLog({
      action: "WITHDRAWAL",
      entityType: "withdrawal",
      entityId: result.rows[0].id,
      description: `Withdrawal recorded: ${amount.toFixed(2)} ETB, reference ${reference}`,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Withdrawal recorded successfully.",
        transaction: result.rows[0],
        remaining_balance: remainingBalance.toFixed(2),
      },
      { status: 201 }
    );
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Withdrawal API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to record withdrawal." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}