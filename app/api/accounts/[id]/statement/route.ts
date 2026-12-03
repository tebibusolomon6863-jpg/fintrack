
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Get account and customer information
    const accountResult = await pool.query(
      `
      SELECT
        a.id,
        a.account_number,
        a.account_type,
        a.currency,
        a.status,
        a.created_at,
        c.customer_code,
        c.first_name,
        c.middle_name,
        c.last_name,
        c.phone,
        c.email,
        c.address,
        c.city
      FROM accounts a
      JOIN customers c ON c.id = a.customer_id
      WHERE a.id = $1
      `,
      [id]
    );

    if (accountResult.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Account not found." },
        { status: 404 }
      );
    }

    // Get posted deposits and withdrawals
    const transactionsResult = await pool.query(
      `
      SELECT
        id,
        reference,
        transaction_type,
        amount,
        currency,
        payment_method,
        description,
        TO_CHAR(posted_at, 'YYYY-MM-DD HH24:MI:SS') AS transaction_date
      FROM financial_transactions
      WHERE account_id = $1
        AND status = 'posted'
        AND transaction_type IN ('deposit', 'withdrawal')
      ORDER BY posted_at ASC, created_at ASC
      `,
      [id]
    );

    const transactions = transactionsResult.rows;

    // Calculate account balance from posted transactions
    let totalDeposits = 0;
    let totalWithdrawals = 0;

    for (const transaction of transactions) {
      const amount = Number(transaction.amount);

      if (transaction.transaction_type === "deposit") {
        totalDeposits += amount;
      }

      if (transaction.transaction_type === "withdrawal") {
        totalWithdrawals += amount;
      }
    }

    const balance = totalDeposits - totalWithdrawals;

    return NextResponse.json({
      success: true,
      account: accountResult.rows[0],
      summary: {
        total_deposits: totalDeposits.toFixed(2),
        total_withdrawals: totalWithdrawals.toFixed(2),
        balance: balance.toFixed(2),
      },
      transactions,
    });
  } catch (error) {
    console.error("Account statement error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to retrieve account statement.",
      },
      { status: 500 }
    );
  }
}
