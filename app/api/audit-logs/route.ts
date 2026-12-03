
import { connection, NextResponse } from "next/server";
import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth/session";

export async function GET(request: Request) {
  await connection();

  try {
    const allowed = await checkPermission("audit_logs:view");

    if (!allowed) {
      return NextResponse.json(
        {
          success: false,
          message: "You do not have permission to view audit logs.",
        },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || "";
    const action = searchParams.get("action") || "";

    const result = await pool.query(
      `
      SELECT
        al.id,
        al.actor_id,
        al.action,
        al.entity_type,
        al.entity_id,
        al.description,
        al.created_at,
        su.full_name AS username
      FROM audit_logs al
      LEFT JOIN staff_users su ON su.id = al.actor_id
      WHERE
        ($1 = '' OR
          al.action ILIKE '%' || $1 || '%' OR
          al.entity_type ILIKE '%' || $1 || '%' OR
          COALESCE(al.description, '') ILIKE '%' || $1 || '%' OR
          COALESCE(su.full_name, '') ILIKE '%' || $1 || '%'
        )
        AND ($2 = '' OR al.action = $2)
      ORDER BY al.created_at DESC
      LIMIT 200
      `,
      [search, action]
    );

    return NextResponse.json({
      success: true,
      logs: result.rows,
    });
  } catch (error) {
    console.error("Audit Logs API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load audit logs.",
      },
      { status: 500 }
    );
  }
}
