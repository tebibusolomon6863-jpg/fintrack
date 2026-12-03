import { createAuditLog } from "@/lib/audit";
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth/session";

export async function POST(request: Request) {
  const allowed = await checkPermission("deposits:create");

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

    const account_id = body.account_id;
    const amount = Number(body.amount);
    const payment_method = body.payment_method;
    const description = body.description || "Customer deposit";

    if (
      !account_id ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(String(body.amount)) ||
      !["cash", "bank_transfer", "mobile_money"].includes(payment_method)
    ) {
      return NextResponse.json(
        { success: false, message: "Please provide valid deposit details." },
        { status: 400 }
      );
    }

    await client.query("BEGIN");

    const accountResult = await client.query(
      `SELECT id, customer_id, currency, status
       FROM accounts
       WHERE id = $1
       FOR UPDATE`,
      [account_id]
    );

    if (accountResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "Account not found." },
        { status: 404 }
      );
    }

    const account = accountResult.rows[0];

    if (account.status !== "active") {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "This account is not active." },
        { status: 400 }
      );
    }

    const reference = `DP-${randomUUID()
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
      VALUES ($1, 'deposit', $2, $3, $4, $5, 'posted', $6, $7, $8, NOW())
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

    await client.query("COMMIT");
await createAuditLog({
  action: "DEPOSIT",
  entityType: "deposit",
  entityId: result.rows[0].id,
  description: `Deposit recorded: ${amount.toFixed(2)} ETB, reference ${reference}`,
});
    return NextResponse.json(
      {
        success: true,
        message: "Deposit recorded successfully.",
        transaction: result.rows[0],
      },
      { status: 201 }
    );
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Deposit API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to record deposit." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
