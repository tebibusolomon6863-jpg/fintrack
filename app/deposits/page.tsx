
"use client";

import { useEffect, useState } from "react";

type Account = {
  id: string;
  account_number: string;
  account_type: string;
  currency: string;
  status: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone: string;
};

export default function DepositsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");

  useEffect(() => {
    async function loadAccounts() {
      try {
        const response = await fetch("/api/accounts");
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error("Unable to load accounts.");
        }

        setAccounts(
          data.accounts.filter(
            (account: Account) => account.status === "active"
          )
        );
      } catch (error) {
        setMessage(
          error instanceof Error ? error.message : "Unable to load accounts."
        );
      } finally {
        setLoading(false);
      }
    }

    loadAccounts();
  }, []);

  const selectedAccount = accounts.find(
    (account) => account.id === accountId
  );

  async function recordDeposit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setReference("");

    try {
      const response = await fetch("/api/deposits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          account_id: accountId,
          amount,
          payment_method: paymentMethod,
          description,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Deposit failed.");
      }

      setMessage("Deposit recorded successfully!");
      setReference(data.transaction.reference);
      setAmount("");
      setDescription("");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to record deposit."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900 md:p-10">
      <div className="mx-auto max-w-4xl">

        <div className="mb-8">
          <p className="mb-2 text-sm text-slate-500">
            Dashboard / Deposits
          </p>

          <h1 className="text-3xl font-bold">
            Deposit Management
          </h1>

          <p className="mt-2 text-slate-500">
            Record deposits into customer accounts.
          </p>
        </div>

        {message && (
          <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 p-4 text-blue-800">
            {message}

            {reference && (
              <p className="mt-2 font-bold">
                Transaction Reference: {reference}
              </p>
            )}
          </div>
        )}

        <form
          onSubmit={recordDeposit}
          className="rounded-xl bg-white p-6 shadow-sm"
        >
          <h2 className="mb-6 text-xl font-bold">
            New Deposit
          </h2>

          <div className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-medium">
                Select Customer Account *
              </label>

              <select
                required
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                disabled={loading}
                className="w-full rounded-lg border bg-white p-3"
              >
                <option value="">
                  {loading ? "Loading accounts..." : "Choose an account"}
                </option>

                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.account_number} — {account.first_name}{" "}
                    {account.last_name} — {account.account_type}
                  </option>
                ))}
              </select>

              {!loading && accounts.length === 0 && (
                <p className="mt-2 text-sm text-orange-600">
                  No active accounts available. Create an account first.
                </p>
              )}
            </div>

            {selectedAccount && (
              <div className="rounded-lg bg-slate-50 p-4">
                <h3 className="mb-3 font-semibold">
                  Customer Information
                </h3>

                <p>
                  <strong>Customer:</strong>{" "}
                  {selectedAccount.first_name}{" "}
                  {selectedAccount.middle_name || ""}{" "}
                  {selectedAccount.last_name}
                </p>

                <p>
                  <strong>Phone:</strong> {selectedAccount.phone}
                </p>

                <p>
                  <strong>Account:</strong>{" "}
                  {selectedAccount.account_number}
                </p>
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-medium">
                Deposit Amount (ETB) *
              </label>

              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter deposit amount"
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Payment Method *
              </label>

              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-lg border bg-white p-3"
              >
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="mobile_money">Mobile Money</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Description
              </label>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional deposit description"
                rows={3}
                className="w-full rounded-lg border p-3"
              />
            </div>

          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving || loading || accounts.length === 0}
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Processing..." : "Record Deposit"}
            </button>

            <button
              type="button"
              onClick={() => {
                setAccountId("");
                setAmount("");
                setDescription("");
                setPaymentMethod("cash");
                setMessage("");
                setReference("");
              }}
              className="rounded-lg border px-6 py-3"
            >
              Clear Form
            </button>
          </div>
        </form>

        <footer className="mt-8 text-center text-sm text-slate-500">
          FinTrack Financial Management System © 2026
        </footer>

      </div>
    </main>
  );
}
