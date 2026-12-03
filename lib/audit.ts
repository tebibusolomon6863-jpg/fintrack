
import pool from "@/lib/db";
import type { PoolClient } from "pg";

type AuditLogInput = {
  actorId?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  description?: string | null;
};

export async function createAuditLog(
  data: AuditLogInput,
  client?: PoolClient,
  throwOnError = false
) {
  try {
    const db = client ?? pool;

    await db.query(
      `
      INSERT INTO audit_logs (
        actor_id,
        action,
        entity_type,
        entity_id,
        description
      )
      VALUES ($1, $2, $3, $4, $5)
      `,
      [
        data.actorId || null,
        data.action,
        data.entityType || null,
        data.entityId || null,
        data.description || null,
      ]
    );
  } catch (error) {
    console.error("Failed to create audit log:", error);

    if (throwOnError) {
      throw error;
    }
  }
}
