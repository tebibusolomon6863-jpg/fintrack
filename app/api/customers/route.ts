import { createAuditLog } from "@/lib/audit";
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import pool from "@/lib/db";
import { checkPermission } from "@/lib/auth/session";
import type { Permission } from "@/lib/auth/permissions";

function isValidUUID(id: unknown): id is string {
  return (
    typeof id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  );
}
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
// Get all customers
export async function GET() {
  const denied = await requirePermission("customers:view");

  if (denied) return denied;

  try {
    const result = await pool.query(
      "SELECT * FROM customers ORDER BY created_at DESC"
    );

    return NextResponse.json({
      success: true,
      customers: result.rows,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { success: false, message: "Unable to retrieve customers." },
      { status: 500 }
    );
  }
}

// Register a new customer
export async function POST(request: Request) {
  const denied = await requirePermission("customers:create");

  if (denied) return denied;

  try {
    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "Invalid customer data." },
        { status: 400 }
      );
    }

    if (
  typeof body.first_name !== "string" ||
  typeof body.last_name !== "string" ||
  typeof body.phone !== "string"
) {
  return NextResponse.json(
    { success: false, message: "Name and phone fields must be valid text." },
    { status: 400 }
  );
}

const optionalFields = [
  "middle_name",
  "email",  "address",
  "city",
  "region",
  "id_type",
  "id_number",
] as const;

if (
  optionalFields.some(
    (field) =>
      body[field] !== undefined &&
      body[field] !== null &&
      typeof body[field] !== "string"
  )
) {
  return NextResponse.json(
    { success: false, message: "Optional customer fields must contain valid text." },
    { status: 400 }
  );
}

const fieldLimits: Record<string, number> = {
  first_name: 100,
  middle_name: 100,
  last_name: 100,
  phone: 30,
  email: 255,
  city: 100,
  region: 100,
  id_type: 50,
  id_number: 100,
};

for (const [field, limit] of Object.entries(fieldLimits)) {
  if (typeof body[field] === "string" && body[field].trim().length > limit) {
    return NextResponse.json(
      {
        success: false,
        message: `${field.replace("_", " ")} must not exceed ${limit} characters.`,
      },
      { status: 400 }
    );
  }
}
const first_name = body.first_name.trim();

const middle_name =
  typeof body.middle_name === "string"
    ? body.middle_name.trim() || null
    : null;

const last_name = body.last_name.trim();
const phone = body.phone.trim();

if (!first_name || !last_name || !phone) {
  return NextResponse.json(
    { success: false, message: "First name, last name and phone are required." },
    { status: 400 }
  );
}
const customer_code = `CUS-${randomUUID().slice(0, 8).toUpperCase()}`;

    const result = await pool.query(
      `INSERT INTO customers (
        customer_code, first_name, middle_name, last_name,
        phone, email, address, city, region, id_type, id_number
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
      [
        customer_code,
        first_name,
        middle_name,
        last_name,
        phone,
        body.email?.trim() || null,
        body.address?.trim() || null,
        body.city?.trim() || null,
        body.region?.trim() || null,
        body.id_type?.trim() || null,
        body.id_number?.trim() || null,
      ]
    );

    await createAuditLog({
      action: "CREATE",
      entityType: "customer",
      entityId: result.rows[0].id,
      description: `Registered customer: ${first_name} ${middle_name || ""} ${last_name}`,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Customer registered successfully.",
        customer: result.rows[0],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Customer registration error:", error);

    return NextResponse.json(
      { success: false, message: "Customer registration failed." },
      { status: 500 }
    );
  }
}

// Update an existing customer
export async function PUT(request: Request) {
  const denied = await requirePermission("customers:edit");

  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    let body;

try {
  body = await request.json();
} catch {
  return NextResponse.json(
    { success: false, message: "Invalid JSON request body." },
    { status: 400 }
  );
}
if (!body || typeof body !== "object" || Array.isArray(body)) {
  return NextResponse.json(
    { success: false, message: "Invalid customer data." },
    { status: 400 }
  );
}

if (
  typeof body.first_name !== "string" ||
  typeof body.last_name !== "string" ||
  typeof body.phone !== "string"
) {
  return NextResponse.json(
    { success: false, message: "Name and phone fields must be valid text." },
    { status: 400 }
  );
}

    if (!isValidUUID(id)) {
  return NextResponse.json(
    { success: false, message: "A valid customer ID is required." },
    { status: 400 }
  );
}

const optionalFields = [
  "middle_name",
  "email",
  "address",
  "city",
  "region",
  "id_type",
  "id_number",
] as const;

if (
  optionalFields.some(
    (field) =>
      body[field] !== undefined &&
      body[field] !== null &&
      typeof body[field] !== "string"
  )
) {
  return NextResponse.json(
    { success: false, message: "Optional customer fields must contain valid text." },
    { status: 400 }
  );
}

const fieldLimits: Record<string, number> = {
  first_name: 100,
  middle_name: 100,
  last_name: 100,
  phone: 30,
  email: 255,
  city: 100,
  region: 100,
  id_type: 50,
  id_number: 100,
};

for (const [field, limit] of Object.entries(fieldLimits)) {
  if (typeof body[field] === "string" && body[field].trim().length > limit) {
    return NextResponse.json(
      {
        success: false,
        message: `${field.replace("_", " ")} must not exceed ${limit} characters.`,
      },
      { status: 400 }
    );
  }
}
const first_name = body.first_name.trim();
const middle_name = body.middle_name?.trim() || null;
const last_name = body.last_name.trim();
const phone = body.phone.trim();

    if (!first_name || !last_name || !phone) {
      return NextResponse.json(
        { success: false, message: "First name, last name and phone are required." },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `UPDATE customers
       SET first_name = $1,
           middle_name = $2,
           last_name = $3,
           phone = $4,
           email = $5,
           address = $6,
           city = $7,
           region = $8,
           id_type = $9,
           id_number = $10
       WHERE id = $11
       RETURNING *`,
      [
        first_name,
        middle_name,
        last_name,
        phone,
        body.email?.trim() || null,
        body.address?.trim() || null,
        body.city?.trim() || null,
        body.region?.trim() || null,
        body.id_type?.trim() || null,
        body.id_number?.trim() || null,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Customer not found." },
        { status: 404 }
      );
    }

    await createAuditLog({
      action: "UPDATE",
      entityType: "customer",
      entityId: id,
      description: `Updated customer: ${first_name} ${last_name}`,
    });

    return NextResponse.json({
      success: true,
      message: "Customer updated successfully.",
      customer: result.rows[0],
    });
  } catch (error) {
    console.error("Customer update error:", error);

    return NextResponse.json(
      { success: false, message: "Customer update failed." },
      { status: 500 }
    );
  }
}
// Delete a customer safely
export async function DELETE(request: Request) {
  const denied = await requirePermission("customers:delete");

  if (denied) return denied;

  const client = await pool.connect();

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!isValidUUID(id)) {
      return NextResponse.json(
        { success: false, message: "A valid customer ID is required." },
        { status: 400 }
      );
    }

    await client.query("BEGIN");

    const customer = await client.query(
      `SELECT id, first_name, last_name
       FROM customers
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (customer.rows.length === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "Customer not found." },
        { status: 404 }
      );
    }

    const linkedRecords = await client.query(
      `SELECT
        EXISTS (SELECT 1 FROM accounts WHERE customer_id = $1) AS has_accounts,
        EXISTS (SELECT 1 FROM credit_accounts WHERE customer_id = $1) AS has_credit,
        EXISTS (SELECT 1 FROM financial_transactions WHERE customer_id = $1) AS has_transactions`,
      [id]
    );

    const linked = linkedRecords.rows[0];

    if (
      linked.has_accounts ||
      linked.has_credit ||
      linked.has_transactions
    ) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        {
          success: false,
          message: "This customer cannot be deleted because financial records are linked to this customer.",
        },
        { status: 409 }
      );
    }

    await client.query(
      "DELETE FROM customers WHERE id = $1",
      [id]
    );

    await createAuditLog(
      {
        action: "DELETE",
        entityType: "customer",
        entityId: id,
        description: `Deleted customer: ${customer.rows[0].first_name} ${customer.rows[0].last_name}`,
      },
      client,
      true
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Customer deleted successfully.",
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Customer deletion error:", error);

    return NextResponse.json(
      { success: false, message: "Customer deletion failed." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}


// Activate or deactivate a customer
export async function PATCH(request: Request) {
  const denied = await requirePermission("customers:edit");

  if (denied) return denied;

  const client = await pool.connect();

  try {
    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "Invalid customer data." },
        { status: 400 }
      );
    }

    const id = body.id;
    const status = body.status;

    if (
      !isValidUUID(id) ||
      typeof status !== "string" ||
      !["active", "inactive"].includes(status)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Valid customer ID and status are required.",
        },
        { status: 400 }
      );
    }

    await client.query("BEGIN");

    const existing = await client.query(
      `SELECT id, status
       FROM customers
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (existing.rows.length === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "Customer not found." },
        { status: 404 }
      );
    }

    if (existing.rows[0].status === status) {
      await client.query("COMMIT");

      return NextResponse.json({
        success: true,
        message: `Customer is already ${status}.`,
      });
    }

    const result = await client.query(
      `UPDATE customers
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );

    await createAuditLog(
      {
        action: "UPDATE",
        entityType: "customer",
        entityId: id,
        description: `Changed customer status to ${status}`,
      },
      client,
      true
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: `Customer ${
        status === "active" ? "activated" : "deactivated"
      } successfully.`,
      customer: result.rows[0],
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Customer status rollback error:", rollbackError);
    }

    console.error("Customer status update error:", error);

    return NextResponse.json(
      { success: false, message: "Customer status update failed." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
