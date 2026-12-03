
"use client";

import { useEffect, useState } from "react";

type Credit = {
  id: string;
  credit_code: string;
  principal: string;
  interest_rate: string;
  interest_method: string;
  status: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone: string;
};

type Schedule = {
  installment_no: number;
  due_date: string;
  principal_due: string;
  interest_due: string;
  amount_paid: string;
  status: string;
};

type RepaymentHistory = {
  reference: string;
  amount: string;
  payment_method: string | null;
  created_at: string;
  description: string | null;
};

export default function RepaymentsPage() {
  const [credits, setCredits] = useState<Credit[]>([]);
  const [selectedCredit, setSelectedCredit] = useState("");
  const [schedule, setSchedule] = useState<Schedule[]>([]);
  const [history, setHistory] = useState<RepaymentHistory[]>([]);
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadCredits() {
    try {
      const response = await fetch("/api/credit");
      const result = await response.json();

      if (result.success) {
        setCredits(result.credits);
      } else {
        setError("Unable to load credit accounts.");
      }
    } catch {
      setError("Unable to connect to the server.");
    }
  }

  async function loadDetails(creditId: string) {
    setSchedule([]);
    setHistory([]);
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `/api/repayments?credit_id=${encodeURIComponent(creditId)}`
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(result.message || "Unable to load repayment details.");
        return;
      }

      setSchedule(result.schedule || []);
      setHistory(result.history || []);
    } catch {
      setError("Unable to load repayment details.");
    }
  }

  useEffect(() => {
    loadCredits();
  }, []);

  useEffect(() => {
    if (selectedCredit) {
      loadDetails(selectedCredit);
    } else {
      setSchedule([]);
      setHistory([]);
    }
  }, [selectedCredit]);

  async function recordRepayment(event: React.FormEvent) {
    event.preventDefault();

    if (!selectedCredit || !amount || Number(amount) <= 0) {
      setError("Please select a credit account and enter a valid amount.");
      return;
    }

    const confirmed = window.confirm(
      `Confirm repayment of ${Number(amount).toFixed(2)} ETB?`
    );

    if (!confirmed) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/repayments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          credit_id: selectedCredit,
          amount: Number(amount),
          payment_method: paymentMethod,
          idempotency_key: crypto.randomUUID(),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(result.message || "Repayment failed.");
        return;
      }

      setMessage(
        `Repayment recorded successfully! Reference: ${result.reference}`
      );

      setAmount("");
      await loadDetails(selectedCredit);
    } catch {
      setError("Unable to record repayment. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const selected = credits.find(
    (credit) => credit.id === selectedCredit
  );

  const totalScheduled = schedule.reduce(
    (sum, item) =>
      sum +
      Number(item.principal_due) +
      Number(item.interest_due),
    0
  );

  const totalPaid = schedule.reduce(
    (sum, item) => sum + Number(item.amount_paid),
    0
  );

  const outstanding = Math.max(0, totalScheduled - totalPaid);

  const formatETB = (value: number) =>
    value.toLocaleString("en-ET", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6">

        <div>
          <p className="text-sm text-slate-500">
            Dashboard / Credit / Repayments
          </p>
          <h1 className="mt-2 text-3xl font-bold">
            Credit Repayments
          </h1>
          <p className="mt-1 text-slate-500">
            Record payments and monitor customer loan repayments.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
            {message}
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">
            Select Credit Account
          </h2>

          <select
            value={selectedCredit}
            onChange={(event) => setSelectedCredit(event.target.value)}
            className="w-full rounded-lg border border-slate-300 p-3"
          >
            <option value="">Choose a credit account</option>

            {credits.map((credit) => (
              <option key={credit.id} value={credit.id}>
                {credit.credit_code} — {credit.first_name}{" "}
                {credit.last_name} — {Number(credit.principal).toLocaleString()} ETB
              </option>
            ))}
          </select>

          {selected && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Customer</p>
                <p className="mt-1 font-semibold">
                  {selected.first_name}{" "}
                  {selected.middle_name || ""}{" "}
                  {selected.last_name}
                </p>
                <p className="text-sm text-slate-500">
                  {selected.phone}
                </p>
              </div>

              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Credit Code</p>
                <p className="mt-1 font-semibold">
                  {selected.credit_code}
                </p>
                <p className="text-sm text-slate-500">
                  {selected.interest_method} interest
                </p>
              </div>
            </div>
          )}
        </div>

        {selectedCredit && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">
                  Total Scheduled
                </p>
                <p className="mt-2 text-2xl font-bold">
                  {formatETB(totalScheduled)} ETB
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">
                  Total Repaid
                </p>
                <p className="mt-2 text-2xl font-bold text-green-600">
                  {formatETB(totalPaid)} ETB
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">
                  Outstanding Balance
                </p>
                <p className="mt-2 text-2xl font-bold text-blue-600">
                  {formatETB(outstanding)} ETB
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-lg font-semibold">
                Record New Repayment
              </h2>

              <form onSubmit={recordRepayment} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Repayment Amount (ETB)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="Enter repayment amount"
                    className="w-full rounded-lg border border-slate-300 p-3"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(event) =>
                      setPaymentMethod(event.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 p-3"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="mobile_money">Mobile Money</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={loading || outstanding <= 0}
                  className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Processing..." : "Record Repayment"}
                </button>
              </form>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b p-5">
                <h2 className="text-lg font-semibold">
                  Repayment Schedule
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="p-4">Installment</th>
                      <th className="p-4">Due Date</th>
                      <th className="p-4">Principal</th>
                      <th className="p-4">Interest</th>
                      <th className="p-4">Amount Paid</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {schedule.map((item) => (
                      <tr
                        key={item.installment_no}
                        className="border-t"
                      >
                        <td className="p-4">
                          {item.installment_no}
                        </td>
                        <td className="p-4">
                          {item.due_date.slice(0, 10).split("-").reverse().join("/")}
                        </td>
                        <td className="p-4">
                          {formatETB(Number(item.principal_due))}
                        </td>
                        <td className="p-4">
                          {formatETB(Number(item.interest_due))}
                        </td>
                        <td className="p-4">
                          {formatETB(Number(item.amount_paid))}
                        </td>
                        <td className="p-4">
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium">
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {schedule.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="p-8 text-center text-slate-500"
                        >
                          No repayment schedule found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b p-5">
                <h2 className="text-lg font-semibold">
                  Repayment History
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="p-4">Reference</th>
                      <th className="p-4">Amount</th>
                      <th className="p-4">Method</th>
                      <th className="p-4">Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {history.map((item) => (
                      <tr key={item.reference} className="border-t">
                        <td className="p-4 font-medium">
                          {item.reference}
                        </td>
                        <td className="p-4">
                          {formatETB(Number(item.amount))} ETB
                        </td>
                        <td className="p-4">
                          {item.payment_method || "N/A"}
                        </td>
                        <td className="p-4">
                          {new Date(item.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}

                    {history.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="p-8 text-center text-slate-500"
                        >
                          No repayments recorded yet.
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
    </div>
  );
}
