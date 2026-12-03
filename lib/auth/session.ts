import { SignJWT, jwtVerify } from "jose";
import { hasPermission, type Permission } from "./permissions";
import { cookies } from "next/headers";
import pool from "@/lib/db";

function getEncodedKey() {
  const secretKey = process.env.SESSION_SECRET;

  if (!secretKey) {
    throw new Error("SESSION_SECRET is not configured.");
  }

  return new TextEncoder().encode(secretKey);
}

// Create a secure login session
export async function createSession(userId: string, role: string) {
  const token = await new SignJWT({ userId, role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(getEncodedKey());

  const cookieStore = await cookies();

  cookieStore.set("fintrack_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

// Verify the login session
export async function getSession() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("fintrack_session")?.value;

    if (!token) {
      return null;
    }

    const { payload } = await jwtVerify(token, getEncodedKey());
    const userId = String(payload.userId);

    if (!userId || userId === "undefined" || userId === "null") {
      return null;
    }

    const result = await pool.query(
      `SELECT id, role, is_active
       FROM staff_users
       WHERE id = $1
       LIMIT 1`,
      [userId]
    );

    const staff = result.rows[0];

    if (!staff || !staff.is_active) {
      return null;
    }

    return {
      userId: String(staff.id),
      role: String(staff.role),
    };
  } catch {
    return null;
  }
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete("fintrack_session");
}

// Check whether the logged-in user has a permission
export async function checkPermission(permission: Permission): Promise<boolean> {
  const session = await getSession();

  if (!session) {
    return false;
  }

  return hasPermission(session.role, permission);
}