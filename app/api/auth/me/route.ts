import { connection, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";

export async function GET() {
  await connection();

  try {    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { success: false, message: "Not authenticated." },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      role: session.role,
    });
  } catch (error) {
    console.error("Session API error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to retrieve staff session." },
      { status: 500 }
    );
  }
}