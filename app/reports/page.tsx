
"use client";

import { useEffect, useState } from "react";

type Summary = {
  total_transactions: string;
  total_deposits: string;
  total_withdrawals: string;
  total_repayments: string;
  total_credit_issued: string;
  outstanding_credit: string;
};

type MonthlyReport = {
  month: string;
  deposits: string;
  withdrawals: string;
  repayments: string;
};

export default function ReportsPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [monthlyReports, setMonthlyReports] = useState<MonthlyReport[]>([]);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReports() {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();

      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);

      const response = await fetch(`/api/reports?${params.toString()}`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load reports.");
      }

      setSummary(data.summary);
      setMonthlyReports(data.monthly_reports);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  function formatMoney(value: string | number) {
    return `${Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ETB`;
  }

  function exportCSV() {
    if (!summary) return;

    const rows = [
      ["FinTrack Financial Report"],
      ["From Date", fromDate || "All dates"],
      ["To Date", toDate || "All dates"],
      [],
      ["Financial Summary", "Amount"],
      ["Total Transactions", summary.total_transactions],
      ["Total Deposits", summary.total_deposits],
      ["Total Withdrawals", summary.total_withdrawals],
      ["Total Repayments", summary.total_repayments],
      ["Total Credit Issued", summary.total_credit_issued],
      ["Current Outstanding Credit", summary.outstanding_credit],
      [],
      ["Monthly Report"],
      ["Month", "Deposits", "Withdrawals", "Repayments"],
      ...monthlyReports.map((item) => [
        item.month,
        item.deposits,
        item.withdrawals,
        item.repayments,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((cell) => {
            const value = String(cell ?? "");
            return `"${value.replace(/"/g, '""')}"`;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "fintrack-financial-report.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  const maxValue = Math.max(
    1,
    ...monthlyReports.map((item) =>
      Math.max(
        Number(item.deposits),
        Number(item.withdrawals),
        Number(item.repayments)
      )
    )
  );

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="text-sm text-slate-500">
            Dashboard / Reports & Analytics
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Reports & Analytics
          </h1>

          <p className="mt-2 text-slate-600">
            Monitor financial performance and business activity.
          </p>
        </div>

        <div className="mb-6 rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">
            Report Date Range
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                From Date
              </label>

              <input
                type="date"
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                To Date
              </label>

              <input
                type="date"
                value={toDate}
                onChange={(event) => setToDate(event.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
              />
            </div>

            <div className="flex items-end gap-2">
              <button
                onClick={loadReports}
                disabled={loading}
                className="flex-1 rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? "Loading..." : "Generate Report"}
              </button>

              <button
                onClick={() => {
                  setFromDate("");
                  setToDate("");
                  setTimeout(() => loadReports(), 0);
                }}
                className="rounded-lg border border-slate-300 px-4 py-3 font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {loading && !summary ? (
          <div className="rounded-xl border bg-white p-10 text-center text-slate-500">
            Loading financial reports...
          </div>
        ) : (
          <>
            <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">
                  Total Transactions
                </p>
                <h2 className="mt-2 text-2xl font-bold text-slate-900">
                  {summary?.total_transactions ?? "0"}
                </h2>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Total Deposits</p>
                <h2 className="mt-2 text-2xl font-bold text-green-700">
                  {formatMoney(summary?.total_deposits ?? 0)}
                </h2>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">Total Withdrawals</p>
                <h2 className="mt-2 text-2xl font-bold text-red-600">
                  {formatMoney(summary?.total_withdrawals ?? 0)}
                </h2>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">
                  Credit Issued
                </p>
                <h2 className="mt-2 text-2xl font-bold text-blue-700">
                  {formatMoney(summary?.total_credit_issued ?? 0)}
                </h2>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">
                  Repayments Collected
                </p>
                <h2 className="mt-2 text-2xl font-bold text-green-700">
                  {formatMoney(summary?.total_repayments ?? 0)}
                </h2>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">
                  Current Outstanding Credit
                </p>
                <h2 className="mt-2 text-2xl font-bold text-orange-600">
                  {formatMoney(summary?.outstanding_credit ?? 0)}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Current balance across active credit accounts
                </p>
              </div>
            </div>

            <div className="mb-6 rounded-xl border bg-white p-5 shadow-sm">
              <h2 className="mb-2 text-lg font-semibold text-slate-900">
                Monthly Financial Activity
              </h2>

              <p className="mb-6 text-sm text-slate-500">
                Comparison of deposits, withdrawals and repayments.
              </p>

              {monthlyReports.length === 0 ? (
                <p className="py-8 text-center text-slate-500">
                  No monthly transactions found for this period.
                </p>
              ) : (
                <div className="space-y-6">
                  {monthlyReports.map((item) => (
                    <div key={item.month}>
                      <p className="mb-3 font-semibold text-slate-800">
                        {item.month}
                      </p>

                      <div className="space-y-3">
                        {[
                          {
                            label: "Deposits",
                            amount: Number(item.deposits),
                            color: "bg-green-600",
                          },
                          {
                            label: "Withdrawals",
                            amount: Number(item.withdrawals),
                            color: "bg-red-500",
                          },
                          {
                            label: "Repayments",
                            amount: Number(item.repayments),
                            color: "bg-blue-600",
                          },
                        ].map((bar) => (
                          <div
                            key={bar.label}
                            className="grid grid-cols-[100px_1fr_auto] items-center gap-3"
                          >
                            <span className="text-sm text-slate-600">
                              {bar.label}
                            </span>

                            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${bar.color}`}
                                style={{
                                  width: `${(bar.amount / maxValue) * 100}%`,
                                }}
                              />
                            </div>

                            <span className="text-sm font-medium text-slate-700">
                              {formatMoney(bar.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Monthly Report Records
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Financial activity grouped by month.
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={exportCSV}
                    className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                  >
                    Export CSV
                  </button>

                  <button
                    onClick={() => window.print()}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Print Report
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-100 text-slate-600">
                    <tr>
                      <th className="p-4">Month</th>
                      <th className="p-4">Deposits</th>
                      <th className="p-4">Withdrawals</th>
                      <th className="p-4">Repayments</th>
                    </tr>
                  </thead>

                  <tbody>
                    {monthlyReports.map((item) => (
                      <tr key={item.month} className="border-t">
                        <td className="p-4 font-medium text-slate-900">
                          {item.month}
                        </td>
                        <td className="p-4 text-green-700">
                          {formatMoney(item.deposits)}
                        </td>
                        <td className="p-4 text-red-600">
                          {formatMoney(item.withdrawals)}
                        </td>
                        <td className="p-4 text-blue-700">
                          {formatMoney(item.repayments)}
                        </td>
                      </tr>
                    ))}

                    {monthlyReports.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="p-8 text-center text-slate-500"
                        >
                          No report records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      <style jsx global>{`
        @media print {
          button {
            display: none !important;
          }

          body {
            background: white !important;
          }

          main {
            padding: 0 !important;
          }

          section,
          div {
            break-inside: avoid;
          }
        }
      `}</style>
    </main>
  );
}
