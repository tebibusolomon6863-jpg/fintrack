
"use client";

import { useEffect, useState } from "react";

type AuditLog = {
  id: string;
  actor_id: string | null;
  username: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  description: string | null;
  created_at: string;
};

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");

  async function loadLogs() {
    try {
      setLoading(true);

      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (action) params.set("action", action);

      const response = await fetch(
        `/api/audit-logs?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load audit logs.");
      }

      setLogs(data.logs || []);
    } catch (error) {
      console.error("Audit logs error:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Unable to load audit logs."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLogs();
  }, []);

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-GB", {
      timeZone: "Africa/Addis_Ababa",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Audit Logs
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor and review important activities performed in FinTrack.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-slate-500">Total Activity Records</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            {logs.length}
          </h2>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-slate-500">Latest Activity</p>
          <h2 className="mt-2 text-lg font-bold text-slate-900">
            {logs.length > 0
              ? formatDate(logs[0].created_at)
              : "No activity yet"}
          </h2>
        </div>
      </div>

      <div className="rounded-xl border bg-white p-5">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search activity, user or description..."
            className="w-full rounded-lg border px-4 py-2 text-sm outline-none focus:border-blue-500"
          />

          <select
            value={action}
            onChange={(e) => setAction(e.target.value)}
            className="rounded-lg border px-4 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All Actions</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
            <option value="LOGIN">LOGIN</option>
            <option value="DEPOSIT">DEPOSIT</option>
            <option value="WITHDRAWAL">WITHDRAWAL</option>
            <option value="REPAYMENT">REPAYMENT</option>
          </select>

          <button
            onClick={loadLogs}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Search
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-4">Date & Time</th>
                <th className="p-4">User</th>
                <th className="p-4">Action</th>
                <th className="p-4">Entity</th>
                <th className="p-4">Description</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-slate-500">
                    Loading audit logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-slate-500">
                    No audit records found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="border-t hover:bg-slate-50">
                    <td className="whitespace-nowrap p-4 text-slate-600">
                      {formatDate(log.created_at)}
                    </td>

                    <td className="p-4 font-medium text-slate-800">
                      {log.username || "System"}
                    </td>

                    <td className="p-4">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {log.action}
                      </span>
                    </td>

                    <td className="p-4 text-slate-600">
                      {log.entity_type || "-"}
                    </td>

                    <td className="min-w-56 p-4 text-slate-600">
                      {log.description || "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 text-xs text-slate-500">
          Showing up to 200 activity records.
        </div>
      </div>
    </div>
  );
}
