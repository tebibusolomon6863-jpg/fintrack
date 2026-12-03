
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM customers) AS total_customers,

        (SELECT COALESCE(SUM(amount), 0)
         FROM financial_transactions
         WHERE transaction_type = 'deposit'
           AND status = 'posted') AS total_deposits,

        (SELECT COALESCE(SUM(amount), 0)
         FROM financial_transactions
         WHERE transaction_type = 'withdrawal'
           AND status = 'posted') AS total_withdrawals,

        (SELECT COALESCE(SUM(
          GREATEST(
            cs.principal_due + cs.interest_due - cs.amount_paid,
            0
          )
        ), 0)
         FROM credit_accounts ca
         JOIN credit_schedule cs ON cs.credit_id = ca.id
         WHERE ca.status = 'active') AS outstanding_credit,

        (SELECT COUNT(*)
         FROM credit_accounts
         WHERE status = 'active') AS active_credit_accounts,

        (SELECT COALESCE(SUM(principal), 0)
         FROM credit_accounts) AS total_credit_issued,

        (SELECT COALESCE(SUM(amount), 0)
         FROM financial_transactions
         WHERE transaction_type = 'repayment'
           AND status = 'posted') AS total_repaid,

        COALESCE(
          (SELECT json_agg(recent)
           FROM (
             SELECT
               ft.reference,
               ft.transaction_type,
               CONCAT_WS(
                 ' ',
                 c.first_name,
                 c.middle_name,
                 c.last_name
               ) AS customer_name,
               ft.amount,
               ft.status,
               ft.created_at
             FROM financial_transactions ft
             LEFT JOIN customers c ON c.id = ft.customer_id
             ORDER BY ft.created_at DESC
             LIMIT 5
           ) recent),
          '[]'::json
        ) AS recent_transactions
    `);

    return NextResponse.json({
      success: true,
      data: result.rows[0],
    });

  } catch (error) {
    console.error("Dashboard API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load dashboard statistics."
      },
      { status: 500 }
    );
  }
}
