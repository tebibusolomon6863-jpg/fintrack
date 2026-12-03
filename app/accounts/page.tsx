
"use client";

import { useEffect, useState } from "react";

type Customer = {
  id: string;
  customer_code: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone: string;
};

type Account = {
  id: string;
  account_number: string;
  customer_id: string;
  account_type: string;
  currency: string;
  status: string;
  created_at: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone: string;
};

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [accountType, setAccountType] = useState("savings");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadData() {
    try {
      const [accountResponse, customerResponse] = await Promise.all([
        fetch("/api/accounts"),
        fetch("/api/customers"),
      ]);

      const accountData = await accountResponse.json();
      const customerData = await customerResponse.json();

      if (!accountResponse.ok || !accountData.success) {
        throw new Error("Unable to load accounts.");
      }

      if (!customerResponse.ok || !customerData.success) {
        throw new Error("Unable to load customers.");
      }

      setAccounts(accountData.accounts);
      setCustomers(customerData.customers);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to load data."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function createAccount(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/accounts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer_id: customerId,
          account_type: accountType,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Account creation failed.");
      }

      setMessage(
        `Account ${data.account.account_number} created successfully!`
      );

      setCustomerId("");
      setAccountType("savings");
      setShowForm(false);

      await loadData();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Account creation failed."
      );
    } finally {
      setSaving(false);
    }
  }

  const filteredAccounts = accounts.filter((account) =>
    [
      account.account_number,
      account.first_name,
      account.middle_name || "",
      account.last_name,
      account.phone,
      account.account_type,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const activeAccounts = accounts.filter(
    (account) => account.status === "active"
  ).length;

  const savingsAccounts = accounts.filter(
    (account) => account.account_type === "savings"
  ).length;

  const currentAccounts = accounts.filter(
    (account) => account.account_type === "current"
  ).length;

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900 md:p-10">
      <div className="mx-auto max-w-7xl">

        {/* Page Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-slate-500">
              Dashboard / Accounts
            </p>

            <h1 className="text-3xl font-bold">
              Accounts Management
            </h1>

            <p className="mt-2 text-slate-500">
              Create and manage customer accounts.
            </p>
          </div>

          <button
            onClick={() => {
              setShowForm(!showForm);
              setMessage("");
            }}
            className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            + Create Account
          </button>
        </div>

        {/* Messages */}
        {message && (
          <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 p-4 text-blue-800">
            {message}
          </div>
        )}

        {/* Statistics */}
        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Accounts" value={accounts.length} color="blue" />
          <StatCard title="Active Accounts" value={activeAccounts} color="green" />
          <StatCard title="Savings Accounts" value={savingsAccounts} color="purple" />
          <StatCard title="Current Accounts" value={currentAccounts} color="orange" />
        </section>

        {/* Create Account Form */}
        {showForm && (
          <form
            onSubmit={createAccount}
            className="mb-6 rounded-xl bg-white p-6 shadow-sm"
          >
            <h2 className="mb-6 text-xl font-bold">
              Create New Customer Account
            </h2>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Select Customer *
                </label>

                <select
                  required
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full rounded-lg border bg-white p-3"
                >
                  <option value="">Choose a customer</option>

                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.first_name}{" "}
                      {customer.middle_name || ""}{" "}
                      {customer.last_name} - {customer.phone}
                    </option>
                  ))}
                </select>

                {customers.length === 0 && (
                  <p className="mt-2 text-sm text-orange-600">
                    No customers available. Register a customer first.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Account Type *
                </label>

                <select
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value)}
                  className="w-full rounded-lg border bg-white p-3"
                >
                  <option value="savings">Savings Account</option>
                  <option value="current">Current Account</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Currency
                </label>

                <input
                  value="ETB - Ethiopian Birr"
                  disabled
                  className="w-full rounded-lg border bg-slate-100 p-3 text-slate-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Account Number
                </label>

                <input
                  value="Automatically generated"
                  disabled
                  className="w-full rounded-lg border bg-slate-100 p-3 text-slate-500"
                />
              </div>

            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving || customers.length === 0}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Creating..." : "Create Account"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border px-6 py-3"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Account Records */}
        <section className="rounded-xl bg-white p-6 shadow-sm">

          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-bold">
              Account Records
            </h2>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search accounts or customers..."
              className="w-full rounded-lg border p-3 md:w-80"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-4">Account Number</th>
                  <th className="p-4">Customer Name</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Account Type</th>
                  <th className="p-4">Currency</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Created Date</th>
<th className="p-4">Actions</th>
                </tr>
              </thead>

              
<tbody>
  {loading ? (
    <tr>
      <td colSpan={8} className="p-10 text-center text-slate-500">
        Loading accounts...
      </td>
    </tr>
  ) : filteredAccounts.length === 0 ? (
    <tr>
      <td colSpan={8} className="p-10 text-center text-slate-500">
        No accounts found. Create your first account.
      </td>
    </tr>
  ) : (
    filteredAccounts.map((account) => (
      <tr key={account.id} className="border-t hover:bg-slate-50">
        <td className="p-4 font-semibold">
          {account.account_number}
        </td>

        <td className="p-4 font-medium">
          {[
            account.first_name,
            account.middle_name,
            account.last_name,
          ].filter(Boolean).join(" ")}
        </td>

        <td className="p-4">{account.phone}</td>

        <td className="p-4 capitalize">
          {account.account_type}
        </td>

        <td className="p-4">{account.currency}</td>

        <td className="p-4">
          <span className="rounded-full bg-green-100 px-3 py-1 text-green-700">
            {account.status}
          </span>
        </td>

        <td className="p-4">
          {new Date(account.created_at).toLocaleDateString()}
        </td>

        <td className="p-4">
          <a
            href={`/accounts/${account.id}/statement`}
            className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            View Statement
          </a>
        </td>
      </tr>
    ))
  )}
</tbody>

            </table>
          </div>
        </section>

        <footer className="mt-8 text-center text-sm text-slate-500">
          FinTrack Financial Management System © 2026
        </footer>

      </div>
    </main>
  );
}

function StatCard({
  title,
  value,
  color,
}: {
  title: string;
  value: number;
  color: string;
}) {
  const colors: Record<string, string> = {
    blue: "bg-blue-100 text-blue-600",
    green: "bg-emerald-100 text-emerald-600",
    purple: "bg-purple-100 text-purple-600",
    orange: "bg-orange-100 text-orange-600",
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <h2 className="mt-3 text-3xl font-bold">{value}</h2>
      <div className={`mt-3 h-1 w-12 rounded ${colors[color]}`} />
    </div>
  );
}
