
import { connection, NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET(request: Request) {
  await connection();

  try {
    const { searchParams } = new URL(request.url);

    const fromDate = searchParams.get("from");
    const toDate = searchParams.get("to");

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (
      (fromDate && !datePattern.test(fromDate)) ||
      (toDate && !datePattern.test(toDate)) ||
      (fromDate && toDate && fromDate > toDate)
    ) {
      return NextResponse.json(
        { success: false, message: "Please provide valid date filters." },
        { status: 400 }
      );
    }

    const values = [fromDate || null, toDate || null];

    const summaryResult = await pool.query(
      `
      SELECT
        (
          SELECT COUNT(*)
          FROM financial_transactions ft
          WHERE ft.status = 'posted'
            AND ft.transaction_type IN ('deposit', 'withdrawal', 'repayment')
            AND ($1::date IS NULL OR
              (ft.created_at AT TIME ZONE 'Africa/Addis_Ababa')::date >= $1::date)
            AND ($2::date IS NULL OR
              (ft.created_at AT TIME ZONE 'Africa/Addis_Ababa')::date <= $2::date)
        ) AS total_transactions,

        (
          SELECT COALESCE(SUM(amount), 0)
          FROM financial_transactions ft
          WHERE ft.transaction_type = 'deposit'
            AND ft.status = 'posted'
            AND ($1::date IS NULL OR
              (ft.created_at AT TIME ZONE 'Africa/Addis_Ababa')::date >= $1::date)
            AND ($2::date IS NULL OR
              (ft.created_at AT TIME ZONE 'Africa/Addis_Ababa')::date <= $2::date)
        ) AS total_deposits,

        (
          SELECT COALESCE(SUM(amount), 0)
          FROM financial_transactions ft
          WHERE ft.transaction_type = 'withdrawal'
            AND ft.status = 'posted'
            AND ($1::date IS NULL OR
              (ft.created_at AT TIME ZONE 'Africa/Addis_Ababa')::date >= $1::date)
            AND ($2::date IS NULL OR
              (ft.created_at AT TIME ZONE 'Africa/Addis_Ababa')::date <= $2::date)
        ) AS total_withdrawals,

        (
          SELECT COALESCE(SUM(amount), 0)
          FROM financial_transactions ft
          WHERE ft.transaction_type = 'repayment'
            AND ft.status = 'posted'
            AND ($1::date IS NULL OR
              (ft.created_at AT TIME ZONE 'Africa/Addis_Ababa')::date >= $1::date)
            AND ($2::date IS NULL OR
              (ft.created_at AT TIME ZONE 'Africa/Addis_Ababa')::date <= $2::date)
        ) AS total_repayments,

        (
          SELECT COALESCE(SUM(principal), 0)
          FROM credit_accounts ca
          WHERE ($1::date IS NULL OR ca.issued_on >= $1::date)
            AND ($2::date IS NULL OR ca.issued_on <= $2::date)
        ) AS total_credit_issued,

        (
          SELECT COALESCE(
            SUM(GREATEST(cs.principal_due + cs.interest_due - cs.amount_paid, 0)),
            0
          )
          FROM credit_schedule cs
          JOIN credit_accounts ca ON ca.id = cs.credit_id
          WHERE ca.status = 'active'
        ) AS outstanding_credit
      `,
      values
    );

    const monthlyResult = await pool.query(
      `
      SELECT
        TO_CHAR(
          DATE_TRUNC(
            'month',
            ft.created_at AT TIME ZONE 'Africa/Addis_Ababa'
          ),
          'YYYY-MM'
        ) AS month,

        COALESCE(SUM(CASE
          WHEN ft.transaction_type = 'deposit' THEN ft.amount
          ELSE 0 END), 0) AS deposits,

        COALESCE(SUM(CASE
          WHEN ft.transaction_type = 'withdrawal' THEN ft.amount
          ELSE 0 END), 0) AS withdrawals,

        COALESCE(SUM(CASE
          WHEN ft.transaction_type = 'repayment' THEN ft.amount
          ELSE 0 END), 0) AS repayments

      FROM financial_transactions ft
      WHERE ft.status = 'posted'
        AND ft.transaction_type IN ('deposit', 'withdrawal', 'repayment')
        AND ($1::date IS NULL OR
          (ft.created_at AT TIME ZONE 'Africa/Addis_Ababa')::date >= $1::date)
        AND ($2::date IS NULL OR
          (ft.created_at AT TIME ZONE 'Africa/Addis_Ababa')::date <= $2::date)

      GROUP BY DATE_TRUNC(
        'month',
        ft.created_at AT TIME ZONE 'Africa/Addis_Ababa'
      )
      ORDER BY DATE_TRUNC(
        'month',
        ft.created_at AT TIME ZONE 'Africa/Addis_Ababa'
      ) DESC
      `,
      values
    );

    return NextResponse.json({
      success: true,
      summary: summaryResult.rows[0],
      monthly_reports: monthlyResult.rows,
    });
  } catch (error) {
    console.error("Reports API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to generate financial reports.",
      },
      { status: 500 }
    );
  }
}
