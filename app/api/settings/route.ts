
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth/session";

// Get organization settings
export async function GET() {
  try {
    const hasAccess = await checkPermission("settings:manage");

    if (!hasAccess) {
      return NextResponse.json(
        { success: false, message: "You do not have permission to view settings." },
        { status: 403 }
      );
    }

    const result = await pool.query(
      `SELECT organization_name, address, phone, email, updated_at
       FROM organization_settings
       WHERE id = 1`
    );

    return NextResponse.json({
      success: true,
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Settings GET error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load settings." },
      { status: 500 }
    );
  }
}

// Update organization settings
export async function PUT(request: Request) {
  try {
    const hasAccess = await checkPermission("settings:manage");

    if (!hasAccess) {
      return NextResponse.json(
        { success: false, message: "You do not have permission to update settings." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const organization_name = String(body.organization_name || "").trim();
    const address = String(body.address || "").trim();
    const phone = String(body.phone || "").trim();
    const email = String(body.email || "").trim();

    if (!organization_name) {
      return NextResponse.json(
        { success: false, message: "Organization name is required." },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `UPDATE organization_settings
       SET organization_name = $1,
           address = $2,
           phone = $3,
           email = $4,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = 1
       RETURNING organization_name, address, phone, email, updated_at`,
      [organization_name, address || null, phone || null, email || null]
    );

    return NextResponse.json({
      success: true,
      message: "Organization settings updated successfully.",
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Settings PUT error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update settings." },
      { status: 500 }
    );
  }
}
