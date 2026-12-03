
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { hasPermission, type Permission } from "@/lib/auth/permissions";

type RecentTransaction = {
  reference: string;
  transaction_type: string;
  customer_name: string;
  amount: number;
  status: string;
  created_at: string;
};

type DashboardStats = {
  total_customers: string;
  total_deposits: string;
  total_withdrawals: string;
  outstanding_credit: string;
  active_credit_accounts: string;
  total_credit_issued: string;
  total_repaid: string;
  recent_transactions: RecentTransaction[];
};

export default function FinTrackDashboard() {
  const router = useRouter();
const [staffRole, setStaffRole] = useState<string | null>(null);

useEffect(() => {
  async function loadStaffRole() {
    try {
      const response = await fetch("/api/auth/me");
      const data = await response.json();

      if (response.ok && data.success) {
        setStaffRole(data.role);
      }
    } catch (error) {
      console.error("Failed to load staff role:", error);
    }
  }

  loadStaffRole();
}, []);
  async function handleLogout() {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Logout failed.");
      }

      router.push("/login");
      router.refresh();
    } catch (error) {
      alert(
        error instanceof Error ? error.message : "Logout failed."
      );
    }
  }
  const [stats, setStats] = useState<DashboardStats>({
  total_customers: "0",
  total_deposits: "0",
  total_withdrawals: "0",
  outstanding_credit: "0",
  active_credit_accounts: "0",
  total_credit_issued: "0",
  total_repaid: "0",
  recent_transactions: [],
});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const response = await fetch("/api/dashboard");
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error("Could not load dashboard statistics.");
        }

        setStats(result.data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Dashboard loading failed."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);
const menuItems: {
  label: string;
  path: string;
  permission: Permission;
}[] = [
  { label: "👥 Customers", path: "/customers", permission: "customers:view" },
  { label: "💰 Accounts", path: "/accounts", permission: "accounts:view" },
  { label: "↕ Transactions", path: "/transactions", permission: "transactions:view" },
  { label: "🏦 Deposits", path: "/deposits", permission: "deposits:view" },
  { label: "↗ Withdrawals", path: "/withdrawals", permission: "withdrawals:view" },
  { label: "📋 Credit Management", path: "/credit", permission: "credit:view" },
  { label: "💳 Repayments", path: "/repayments", permission: "repayments:view" },
  { label: "📊 Reports", path: "/reports", permission: "reports:view" },
  { label: "📜 Audit Logs", path: "/audit-logs", permission: "audit_logs:view" },
  { label: "👨‍💼 Staff Management", path: "/staff", permission: "staff:manage" },
  { label: "⚙ Settings", path: "/settings", permission: "settings:manage" },
];
  const money = (value: string | number) =>
  Number(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " ETB";

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">

        <aside className="hidden w-64 bg-slate-950 text-white md:flex md:flex-col">
          <div className="border-b border-slate-800 p-6">
            <h1 className="text-2xl font-bold">
              Fin<span className="text-emerald-400">Track</span>
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Financial Management System
            </p>
          </div>

        <nav className="flex-1 space-y-2 p-4">
  {staffRole && hasPermission(staffRole, "dashboard:view") && (
    <div
      onClick={() => router.push("/")}
      className="cursor-pointer rounded-lg bg-emerald-600 px-4 py-3 font-medium"
    >
      ▦ Dashboard
    </div>
  )}

  {staffRole ? (
    menuItems
      .filter((item) => hasPermission(staffRole, item.permission))
      .map((item) => (
        <div
          key={item.path}
          onClick={() => router.push(item.path)}
          className="cursor-pointer rounded-lg px-4 py-3 text-slate-300 hover:bg-slate-800"
        >
          {item.label}
        </div>
      ))
  ) : (
    <p className="px-4 py-3 text-sm text-slate-400">
      Loading permissions...
    </p>
  )}
</nav>

          <div className="border-t border-slate-800 p-4">
            <p className="text-sm font-medium">Administrator</p>
            <p className="text-xs text-slate-400">FinTrack System</p>
          </div>
        </aside>

        <main className="flex-1 overflow-hidden">
          <header className="flex items-center justify-between border-b bg-white px-6 py-5">
  <div>
    <h2 className="text-2xl font-bold">Dashboard</h2>
    <p className="text-sm text-slate-500">
      Financial overview and business activity
    </p>
  </div>

  <div className="flex items-center gap-3">
    <div className="rounded-full bg-emerald-100 px-4 py-2 text-sm font-medium text-emerald-700">
      ● System Online
    </div>

    <button
      onClick={handleLogout}
      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
    >
      Logout
    </button>
  </div>
</header>
            

          <div className="space-y-6 overflow-y-auto p-6">
            <section className="rounded-2xl bg-slate-900 p-6 text-white">
              <p className="text-sm text-slate-300">
                Welcome to FinTrack
              </p>
              <h3 className="mt-2 text-2xl font-bold">
                Financial Management Dashboard
              </h3>
              <p className="mt-2 text-slate-400">
                Manage customers, deposits, withdrawals, credit and repayments
                from one place.
              </p>
            </section>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                {error}
              </div>
            )}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Total Customers"
                value={loading ? "Loading..." : stats.total_customers}
                icon="👥"
                color="blue"
              />
              <StatCard
                title="Total Deposits"
                value={loading ? "Loading..." : money(stats.total_deposits)}
                icon="💰"
                color="green"
              />
              <StatCard
                title="Total Withdrawals"
                value={loading ? "Loading..." : money(stats.total_withdrawals)}
                icon="↗"
                color="orange"
              />
              <StatCard
                title="Outstanding Credit"
                value={loading ? "Loading..." : money(stats.outstanding_credit)}
                icon="🏦"
                color="purple"
              />
            </section>

            <section className="rounded-xl border bg-white p-6 shadow-sm">
  <h3 className="mb-4 text-lg font-bold">Quick Actions</h3>

  <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
    {staffRole && hasPermission(staffRole, "customers:create") && (
      <QuickAction
        title="Add Customer"
        icon="＋"
        onClick={() => router.push("/customers")}
      />
    )}

    {staffRole && hasPermission(staffRole, "deposits:create") && (
      <QuickAction
        title="New Deposit"
        icon="💰"
        onClick={() => router.push("/deposits")}
      />
    )}

    {staffRole && hasPermission(staffRole, "withdrawals:create") && (
      <QuickAction
        title="New Withdrawal"
        icon="↗"
        onClick={() => router.push("/withdrawals")}
      />
    )}

    {staffRole && hasPermission(staffRole, "credit:manage") && (
      <QuickAction
        title="New Credit"
        icon="🏦"
        onClick={() => router.push("/credit")}
      />
    )}
  </div>
</section>

            <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-bold">Recent Transactions</h3>
                  <button
  onClick={() => router.push("/transactions")}
  className="text-sm text-emerald-600 hover:text-emerald-700"
>
  View all →
</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
<thead>
  <tr className="border-b text-slate-500">
    <th className="py-3">Transaction</th>
    <th className="py-3">Customer</th>
    <th className="py-3">Amount</th>
    <th className="py-3">Status</th>
  </tr>
</thead>
                   <tbody>
  {stats.recent_transactions.length > 0 ? (
    stats.recent_transactions.map((transaction) => (
      <tr key={transaction.reference} className="border-b">
        <td className="py-3">
          <div className="font-medium">{transaction.reference}</div>
          <div className="text-xs capitalize text-slate-500">
            {transaction.transaction_type}
          </div>
        </td>
        <td className="py-3">
          {transaction.customer_name || "Unknown customer"}
        </td>
        <td className="py-3">{money(transaction.amount)}</td>
        <td className="py-3">
          <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-700">
            {transaction.status}
          </span>
        </td>
      </tr>
    ))
  ) : (
    <tr>
      <td colSpan={4} className="py-10 text-center text-slate-400">
        No transactions recorded yet.
      </td>
    </tr>
  )}
</tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border bg-white p-6 shadow-sm">
                <h3 className="mb-4 text-lg font-bold">Credit Summary</h3>
               <div className="space-y-4">
  <SummaryRow
    title="Active Credit Accounts"
    value={stats.active_credit_accounts}
  />
  <SummaryRow
    title="Total Credit Issued"
    value={money(stats.total_credit_issued)}
  />
  <SummaryRow
    title="Total Repaid"
    value={money(stats.total_repaid)}
  />
  <SummaryRow
    title="Remaining Balance"
    value={money(stats.outstanding_credit)}
  />
</div>
              </div>
            </section>

            <footer className="pb-4 text-center text-sm text-slate-500">
              FinTrack Financial Management System © 2026
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: string;
  icon: string;
  color: string;
}) {
  const colors: Record<string, string> = {
    blue: "bg-blue-100 text-blue-600",
    green: "bg-emerald-100 text-emerald-600",
    orange: "bg-orange-100 text-orange-600",
    purple: "bg-purple-100 text-purple-600",
  };

  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>
        <div className={`rounded-lg p-3 ${colors[color]}`}>
          <span className="text-xl">{icon}</span>
        </div>
      </div>
      <h3 className="mt-4 text-2xl font-bold">{value}</h3>
      <p className="mt-2 text-xs text-slate-400">Financial overview</p>
    </div>
  );
}

function QuickAction({
  title,
  icon,
  onClick,
}: {
  title: string;
  icon: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="rounded-xl border border-slate-200 p-4 text-left transition hover:border-emerald-500 hover:bg-emerald-50"
    >
      <div className="mb-3 text-2xl">{icon}</div>
      <p className="text-sm font-semibold">{title}</p>
    </button>
  );
}

function SummaryRow({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between border-b pb-3">
      <span className="text-sm text-slate-500">{title}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
