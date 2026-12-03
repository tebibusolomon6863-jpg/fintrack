
import { NextResponse } from "next/server";
import { scryptSync, timingSafeEqual } from "crypto";
import pool from "@/lib/db";
import { createSession } from "@/lib/auth/session";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: "Email and password are required." },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `SELECT id, email, password_hash, role, is_active
       FROM staff_users
       WHERE email = $1
       LIMIT 1`,
      [email]
    );

    if (result.rows.length === 0 || !result.rows[0].is_active) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password." },
        { status: 401 }
      );
    }

    const staff = result.rows[0];
    const [salt, storedHash] = staff.password_hash.split(":");

    if (!salt || !storedHash || !/^[a-f0-9]{128}$/i.test(storedHash)) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password." },
        { status: 401 }
      );
    }

    const suppliedHash = scryptSync(password, salt, 64);
    const savedHash = Buffer.from(storedHash, "hex");

    if (!timingSafeEqual(suppliedHash, savedHash)) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password." },
        { status: 401 }
      );
    }

    await createSession(staff.id, staff.role);

    return NextResponse.json({
      success: true,
      message: "Login successful.",
      staff: {
        id: staff.id,
        email: staff.email,
        role: staff.role,
      },
    });
  } catch (error) {
    console.error("Staff login error:", error);

    return NextResponse.json(
      { success: false, message: "Login failed. Please try again." },
      { status: 500 }
    );
  }
}
