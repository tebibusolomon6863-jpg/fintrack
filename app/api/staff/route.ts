import { NextResponse } from "next/server";
import { randomUUID, randomBytes, scryptSync } from "crypto";
import pool from "@/lib/db";
import { createAuditLog } from "@/lib/audit";
import { checkPermission } from "@/lib/auth/session";
async function requireAdmin() {
  const allowed = await checkPermission("staff:manage");

  if (!allowed) {
    return NextResponse.json(
      { success: false, message: "Super Admin access required." },
      { status: 403 }
    );
  }

  return null;
}

// Get all staff members
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const result = await pool.query(
      `SELECT
        id,
        full_name,
        email,
        phone,
        role,
        is_active,
        created_at
       FROM staff_users
       ORDER BY created_at DESC`
    );

    return NextResponse.json({
      success: true,
      staff: result.rows,
    });
  } catch (error) {
    console.error("Get staff error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to retrieve staff." },
      { status: 500 }
    );
  }
}

// Register new staff member
export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = await request.json();

    const full_name = String(body.full_name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const role = String(body.role || "cashier");
    const password = String(body.password || "");

    if (!full_name || !email || !phone || !password) {
      return NextResponse.json(
        { success: false, message: "All fields are required." },
        { status: 400 }
      );
    }

    if (!["cashier", "manager", "super_admin", "auditor"].includes(role)) {
      return NextResponse.json(
        { success: false, message: "Invalid staff role." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { success: false, message: "Password must contain at least 8 characters." },
        { status: 400 }
      );
    }

    const salt = randomBytes(16).toString("hex");
    const password_hash =
      salt + ":" + scryptSync(password, salt, 64).toString("hex");

    const id = randomUUID();

    const result = await pool.query(
      `INSERT INTO staff_users (
        id,
        full_name,
        email,
        phone,
        password_hash,
        role,
        is_active
      )
      VALUES ($1, $2, $3, $4, $5, $6, true)
      RETURNING
        id,
        full_name,
        email,
        phone,
        role,
        is_active,
        created_at`,
      [id, full_name, email, phone, password_hash, role]
    );

    await createAuditLog({
      action: "CREATE",
      entityType: "staff",
      entityId: id,
      description: `Registered staff member: ${full_name}`,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Staff registered successfully.",
        staff: result.rows[0],
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return NextResponse.json(
        { success: false, message: "This email address is already registered." },
        { status: 409 }
      );
    }

    console.error("Register staff error:", error);

    return NextResponse.json(
      { success: false, message: "Staff registration failed." },
      { status: 500 }
    );
  }
}

// Activate or deactivate a staff member
export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = await request.json();

    const id = body.id;
    const is_active = body.is_active;

    if (!id || typeof is_active !== "boolean") {
      return NextResponse.json(
        { success: false, message: "Invalid staff information." },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `UPDATE staff_users
       SET is_active = $1
       WHERE id = $2
       RETURNING id, full_name, email, phone, role, is_active, created_at`,
      [is_active, id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Staff member not found." },
        { status: 404 }
      );
    }

    await createAuditLog({
      action: "UPDATE",
      entityType: "staff",
      entityId: id,
      description: `${is_active ? "Activated" : "Deactivated"} staff member: ${result.rows[0].full_name}`,
    });

    return NextResponse.json({
      success: true,
      message: "Staff status updated successfully.",
      staff: result.rows[0],
    });
  } catch (error) {
    console.error("Update staff status error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update staff status." },
      { status: 500 }
    );
  }
}

// Edit staff member
export async function PUT(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = await request.json();

    const id = String(body.id || "").trim();
    const full_name = String(body.full_name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const role = String(body.role || "");
const password = String(body.password || "");

if (password && password.length < 8) {
  return NextResponse.json(
    { success: false, message: "Password must be at least 8 characters." },
    { status: 400 }
  );
}

let new_password_hash: string | null = null;

if (password) {
  const salt = randomBytes(16).toString("hex");
  new_password_hash =
    salt + ":" + scryptSync(password, salt, 64).toString("hex");
}
    if (!id || !full_name || !email || !phone || !role) {
      return NextResponse.json(
        { success: false, message: "All fields are required." },
        { status: 400 }
      );
    }

    if (!["cashier", "manager", "super_admin", "auditor"].includes(role)) {
      return NextResponse.json(
        { success: false, message: "Invalid staff role." },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `UPDATE staff_users
       SET full_name = $1,
    email = $2,
    phone = $3,
    role = $4,
    password_hash = COALESCE($5, password_hash)
WHERE id = $6
       RETURNING id, full_name, email, phone, role, is_active, created_at`,
      [full_name, email, phone, role, new_password_hash, id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Staff member not found." },
        { status: 404 }
      );
    }

    await createAuditLog({
      action: "UPDATE",
      entityType: "staff",
      entityId: id,
      description: `Updated staff member: ${full_name}`,
    });

    return NextResponse.json({
      success: true,
      message: "Staff updated successfully.",
      staff: result.rows[0],
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return NextResponse.json(
        { success: false, message: "This email is already registered." },
        { status: 409 }
      );
    }

    console.error("Edit staff error:", error);

    return NextResponse.json(
      { success: false, message: "Staff update failed." },
      { status: 500 }
    );
  }
}