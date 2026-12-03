import { createAuditLog } from "@/lib/audit";
import { NextResponse } from "next/server";
import { randomInt } from "crypto";
import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth/session";
import type { Permission } from "@/lib/auth/permissions";

async function requirePermission(permission: Permission) {
  const allowed = await checkPermission(permission);

  if (!allowed) {
    return NextResponse.json(
      { success: false, message: "You do not have permission to perform this action." },
      { status: 403 }
    );
  }

  return null;
}
// GET: Retrieve all accounts with customer information
export async function GET() {
  const denied = await requirePermission("accounts:view");

  if (denied) return denied;

  try {
    const result = await pool.query(`
      SELECT
        a.id,
        a.account_number,
        a.customer_id,
        a.account_type,
        a.currency,
        a.status,
        a.created_at,
        c.first_name,
        c.middle_name,
        c.last_name,
        c.phone
      FROM accounts a
      JOIN customers c ON c.id = a.customer_id
      ORDER BY a.created_at DESC
    `);

    return NextResponse.json({
      success: true,
      accounts: result.rows,
    });
  } catch (error) {
    console.error("Accounts retrieval error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to retrieve accounts." },
      { status: 500 }
    );
  }
}

// POST: Create a new customer account
export async function POST(request: Request) {
  const denied = await requirePermission("accounts:manage");

  if (denied) return denied;

  try {
    const body = await request.json();

    const customer_id = body.customer_id;
    const account_type = body.account_type?.trim().toLowerCase();

    if (!customer_id || !["savings", "current"].includes(account_type)) {
      return NextResponse.json(
        {
          success: false,
          message: "Please select a customer and a valid account type.",
        },
        { status: 400 }
      );
    }

    let account_number = "";

    // Generate a unique 10-digit account number
    for (let attempt = 0; attempt < 10; attempt++) {
      account_number = String(randomInt(1000000000, 2147483647));

      const existing = await pool.query(
        "SELECT id FROM accounts WHERE account_number = $1",
        [account_number]
      );

      if (existing.rows.length === 0) break;

      account_number = "";
    }

    if (!account_number) {
      return NextResponse.json(
        { success: false, message: "Could not generate an account number." },
        { status: 500 }
      );
    }

    const result = await pool.query(
      `INSERT INTO accounts (account_number, customer_id, account_type)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [account_number, customer_id, account_type]
    );

       await createAuditLog({
      action: "CREATE",
      entityType: "account",
      entityId: result.rows[0].id,
      description: `Created ${account_type} account: ${account_number}`,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Account created successfully.",
        account: result.rows[0],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Account creation error:", error);

    return NextResponse.json(
      { success: false, message: "Account creation failed." },
      { status: 500 }
    );
  }
}
