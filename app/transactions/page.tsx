
"use client";

import { useEffect, useState } from "react";

type Transaction = {
  id: string;
  reference: string;
  transaction_type: string;
  amount: string;
  currency: string;
  status: string;
  payment_method: string | null;
  description: string | null;
  created_at: string;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  phone: string | null;
  account_number: string | null;
};

type Summary = {
  total_transactions: string;
  total_deposits: string;
  total_withdrawals: string;
  posted_transactions: string;
  pending_transactions: string;
};

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");

  async function loadTransactions() {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();

      if (search.trim()) params.set("search", search.trim());
      if (type !== "all") params.set("type", type);
      if (status !== "all") params.set("status", status);

      const response = await fetch(
        `/api/transactions?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load transactions.");
      }

      setTransactions(data.transactions);
      setSummary(data.summary);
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
    loadTransactions();
  }, [search, type, status]);

  function formatMoney(amount: string, currency: string) {
    return `${Number(amount).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${currency}`;
  }

  function formatDate(date: string) {
    return date.replace("T", " ").slice(0, 16);
  }

  function customerName(transaction: Transaction) {
    return [
      transaction.first_name,
      transaction.middle_name,
      transaction.last_name,
    ]
      .filter(Boolean)
      .join(" ") || "N/A";
  }

  function statusStyle(value: string) {
    switch (value) {
      case "posted":
        return "bg-green-100 text-green-700";
      case "pending":
        return "bg-yellow-100 text-yellow-700";
      case "rejected":
        return "bg-red-100 text-red-700";
      case "reversed":
        return "bg-purple-100 text-purple-700";
      default:
        return "bg-slate-100 text-slate-700";
    }
  }

  function typeStyle(value: string) {
    if (value === "deposit" || value === "repayment") {
      return "text-green-700";
    }

    if (value === "withdrawal" || value === "credit_issuance") {
      return "text-red-700";
    }

    return "text-slate-700";
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="text-sm text-slate-500">
            Dashboard / Transactions
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Transaction Management
          </h1>

          <p className="mt-2 text-slate-600">
            View and monitor all financial transactions.
          </p>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Transactions</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              {summary?.total_transactions ?? "0"}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Deposits</p>
            <h2 className="mt-2 text-2xl font-bold text-green-700">
              {Number(summary?.total_deposits ?? 0).toLocaleString(
                "en-US",
                { minimumFractionDigits: 2 }
              )}{" "}
              ETB
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Withdrawals</p>
            <h2 className="mt-2 text-2xl font-bold text-red-600">
              {Number(summary?.total_withdrawals ?? 0).toLocaleString(
                "en-US",
                { minimumFractionDigits: 2 }
              )}{" "}
              ETB
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Posted Transactions</p>
            <h2 className="mt-2 text-2xl font-bold text-blue-700">
              {summary?.posted_transactions ?? "0"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Pending: {summary?.pending_transactions ?? "0"}
            </p>
          </div>
        </div>

        <div className="mb-6 rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">
            Search and Filter
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customer, reference, account..."
              className="rounded-lg border border-slate-300 p-3 text-slate-900"
            />

            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="rounded-lg border border-slate-300 p-3 text-slate-900"
            >
              <option value="all">All Transaction Types</option>
              <option value="deposit">Deposits</option>
              <option value="withdrawal">Withdrawals</option>
              <option value="credit_issuance">Credit Issuance</option>
              <option value="repayment">Repayments</option>
              <option value="fee">Fees</option>
              <option value="interest">Interest</option>
              <option value="adjustment">Adjustments</option>
              <option value="reversal">Reversals</option>
            </select>

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="rounded-lg border border-slate-300 p-3 text-slate-900"
            >
              <option value="all">All Statuses</option>
              <option value="posted">Posted</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="reversed">Reversed</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="border-b p-5">
            <h2 className="text-lg font-semibold text-slate-900">
              Transaction Records
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {transactions.length} transactions found
            </p>
          </div>

          {error && (
            <div className="m-5 rounded-lg bg-red-50 p-4 text-red-700">
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-4">Reference</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Account</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Payment Method</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Date</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="p-10 text-center text-slate-500">
                      Loading transactions...
                    </td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-10 text-center text-slate-500">
                      No transactions found.
                    </td>
                  </tr>
                ) : (
                  transactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="border-t hover:bg-slate-50"
                    >
                      <td className="p-4 font-semibold text-blue-700">
                        {transaction.reference}
                      </td>

                      <td className="p-4">
                        <p className="font-medium text-slate-900">
                          {customerName(transaction)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {transaction.phone || "N/A"}
                        </p>
                      </td>

                      <td className="p-4 text-slate-700">
                        {transaction.account_number || "N/A"}
                      </td>

                      <td className={`p-4 font-medium ${typeStyle(transaction.transaction_type)}`}>
                        {transaction.transaction_type.replaceAll("_", " ")}
                      </td>

                      <td className="p-4 font-semibold text-slate-900">
                        {formatMoney(transaction.amount, transaction.currency)}
                      </td>

                      <td className="p-4 text-slate-700">
                        {transaction.payment_method?.replaceAll("_", " ") || "N/A"}
                      </td>

                      <td className="p-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(transaction.status)}`}>
                          {transaction.status}
                        </span>
                      </td>

                      <td className="whitespace-nowrap p-4 text-slate-600">
                        {formatDate(transaction.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
