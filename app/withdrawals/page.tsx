
"use client";

import { useEffect, useState } from "react";

type Account = {
  id: string;
  account_number: string;
  account_type: string;
  currency: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone: string;
};

export default function WithdrawalsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [description, setDescription] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  useEffect(() => {
    async function loadAccounts() {
      try {
        const response = await fetch("/api/accounts");
        const data = await response.json();

        if (data.success) {
          setAccounts(
            data.accounts.filter(
              (account: Account) => account.account_type && account.id
            )
          );
        }
      } catch {
        setError("Unable to load accounts.");
      }
    }

    loadAccounts();
  }, []);

  async function loadBalance(id: string) {
    setAccountId(id);
    setBalance(null);
    setError("");
    setMessage("");
    setReference("");

    if (!id) return;

    try {
      const response = await fetch(`/api/accounts/${id}/statement`);
      const data = await response.json();

      if (data.success) {
        setBalance(Number(data.summary.balance));
      } else {
        setError("Unable to load account balance.");
      }
    } catch {
      setError("Unable to load account balance.");
    }
  }

  async function recordWithdrawal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");
    setReference("");

    try {
      const response = await fetch("/api/withdrawals", {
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
        setError(data.message || "Unable to record withdrawal.");
        return;
      }

      setMessage("Withdrawal recorded successfully.");
      setReference(data.transaction.reference);
      setBalance(Number(data.remaining_balance));
      setAmount("");
      setDescription("");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const selectedAccount = accounts.find(
    (account) => account.id === accountId
  );

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <p className="text-sm text-slate-500">Dashboard / Withdrawals</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Withdrawal Management
          </h1>
          <p className="mt-2 text-slate-600">
            Record customer withdrawals and monitor account balances.
          </p>
        </div>

        <form
          onSubmit={recordWithdrawal}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="mb-6 text-xl font-semibold text-slate-900">
            Record a Withdrawal
          </h2>

          <div className="mb-5">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Select Account
            </label>

            <select
              required
              value={accountId}
              onChange={(event) => loadBalance(event.target.value)}
              className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
            >
              <option value="">Choose an account</option>

              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.account_number} — {account.first_name}{" "}
                  {account.last_name} — {account.account_type}
                </option>
              ))}
            </select>
          </div>

          {selectedAccount && (
            <div className="mb-5 rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Customer</p>
              <p className="font-semibold text-slate-900">
                {selectedAccount.first_name}{" "}
                {selectedAccount.middle_name
                  ? selectedAccount.middle_name + " "
                  : ""}
                {selectedAccount.last_name}
              </p>

              <p className="mt-1 text-sm text-slate-600">
                {selectedAccount.phone}
              </p>

              <p className="mt-3 text-sm text-slate-500">
                Available Balance
              </p>

              <p className="text-2xl font-bold text-green-700">
                {balance === null
                  ? "Loading..."
                  : `${balance.toFixed(2)} ${selectedAccount.currency}`}
              </p>
            </div>
          )}

          <div className="mb-5">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Withdrawal Amount (ETB)
            </label>

            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="Enter withdrawal amount"
              className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
            />
          </div>

          <div className="mb-5">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Payment Method
            </label>

            <select
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value)}
              className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
            >
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="mobile_money">Mobile Money</option>
            </select>
          </div>

          <div className="mb-6">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Description
            </label>

            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Optional withdrawal description"
              rows={3}
              className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
            />
          </div>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-4 rounded-lg bg-green-50 p-4 text-sm text-green-800">
              <p className="font-semibold">{message}</p>
              <p className="mt-1">
                Transaction Reference: <strong>{reference}</strong>
              </p>
              <p className="mt-1">
                Remaining Balance:{" "}
                <strong>
                  {balance?.toFixed(2)} {selectedAccount?.currency}
                </strong>
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || balance === null || !accountId}
            className="w-full rounded-lg bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Processing..." : "Record Withdrawal"}
          </button>
        </form>
      </div>
    </main>
  );
}
