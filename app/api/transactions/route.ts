
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth/session";
export async function GET(request: Request) {
const hasAccess = await checkPermission("transactions:view");

if (!hasAccess) {
  return NextResponse.json(
    { success: false, message: "You do not have permission to view transactions." },
    { status: 403 }
  );
}
  try {
    const { searchParams } = new URL(request.url);

    const type = searchParams.get("type");
    const search = searchParams.get("search");
    const status = searchParams.get("status");

    const conditions: string[] = [];
    const values: (string)[] = [];

    if (type && type !== "all") {
      values.push(type);
      conditions.push(`ft.transaction_type = $${values.length}`);
    }

    if (status && status !== "all") {
      values.push(status);
      conditions.push(`ft.status = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      const index = values.length;

      conditions.push(`(
        ft.reference ILIKE $${index}
        OR ft.transaction_type ILIKE $${index}
        OR c.first_name ILIKE $${index}
        OR c.middle_name ILIKE $${index}
        OR c.last_name ILIKE $${index}
        OR a.account_number ILIKE $${index}
        OR ft.description ILIKE $${index}
      )`);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const result = await pool.query(
      `SELECT
        ft.id,
        ft.reference,
        ft.transaction_type,
        ft.amount,
        ft.currency,
        ft.status,
        ft.payment_method,
        ft.description,
        TO_CHAR(ft.created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at,
        c.first_name,
        c.middle_name,
        c.last_name,
        c.phone,
        a.account_number
      FROM financial_transactions ft
      LEFT JOIN customers c ON c.id = ft.customer_id
      LEFT JOIN accounts a ON a.id = ft.account_id
      ${whereClause}
      ORDER BY ft.created_at DESC`,
      values
    );

    const summaryResult = await pool.query(`
      SELECT
        COUNT(*) AS total_transactions,
        COALESCE(SUM(CASE
          WHEN transaction_type = 'deposit' AND status = 'posted'
          THEN amount ELSE 0 END), 0) AS total_deposits,
        COALESCE(SUM(CASE
          WHEN transaction_type = 'withdrawal' AND status = 'posted'
          THEN amount ELSE 0 END), 0) AS total_withdrawals,
        COUNT(*) FILTER (WHERE status = 'posted') AS posted_transactions,
        COUNT(*) FILTER (WHERE status = 'pending') AS pending_transactions
      FROM financial_transactions
    `);

    return NextResponse.json({
      success: true,
      transactions: result.rows,
      summary: summaryResult.rows[0],
    });
  } catch (error) {
    console.error("Transactions API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load transactions.",
      },
      { status: 500 }
    );
  }
}
