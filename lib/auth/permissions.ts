
export type StaffRole =
  | "super_admin"
  | "manager"
  | "cashier"
  | "auditor";

export type Permission =
  | "dashboard:view"
| "transactions:view"
  | "customers:view"
  | "customers:create"
  | "customers:edit"
| "customers:delete"
  | "accounts:view"
  | "accounts:manage"
  | "deposits:view"
  | "deposits:create"
  | "withdrawals:view"
  | "withdrawals:create"
  | "withdrawals:approve"
  | "credit:view"
  | "credit:manage"
  | "repayments:view"
  | "repayments:create"
  | "reports:view"
  | "reports:export"
  | "audit_logs:view"
  | "staff:manage"
  | "settings:manage";

const rolePermissions: Record<StaffRole, Permission[]> = {
  super_admin: [
"transactions:view",
    "dashboard:view",
    "customers:view",
    "customers:create",
    "customers:edit",
"customers:delete",
    "accounts:view",
    "accounts:manage",
    "deposits:view",
    "deposits:create",
    "withdrawals:view",
    "withdrawals:create",
    "withdrawals:approve",
    "credit:view",
    "credit:manage",
    "repayments:view",
    "repayments:create",
    "reports:view",
    "reports:export",
    "audit_logs:view",
    "staff:manage",
    "settings:manage",
  ],

  manager: [
    "dashboard:view",
    "transactions:view",
    "customers:view",
    "customers:create",
    "customers:edit",
"customers:delete",
    "accounts:view",
    "accounts:manage",
    "deposits:view",
    "deposits:create",
    "withdrawals:view",
    "withdrawals:approve",
    "credit:view",
    "credit:manage",
    "repayments:view",
    "repayments:create",
    "reports:view",
    "reports:export",
    "audit_logs:view",
  ],

  cashier: [
    "dashboard:view",
    "transactions:view",
    "customers:view",
    "customers:create",
    "customers:edit",
    "accounts:view",
    "deposits:view",
    "deposits:create",
    "withdrawals:view",
    "withdrawals:create",
    "credit:view",
    "repayments:view",
    "repayments:create",
    "reports:view",
  ],

  auditor: [
    "dashboard:view",
    "transactions:view",
    "customers:view",
    "accounts:view",
    "deposits:view",
    "withdrawals:view",
    "credit:view",
    "repayments:view",
    "reports:view",
    "reports:export",
    "audit_logs:view",
  ],
};

export function hasPermission(
  role: string,
  permission: Permission
): boolean {
  if (!Object.prototype.hasOwnProperty.call(rolePermissions, role)) {
    return false;
  }

  return rolePermissions[role as StaffRole].includes(permission);
}
