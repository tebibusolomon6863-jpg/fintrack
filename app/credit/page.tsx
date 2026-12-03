
"use client";

import { useEffect, useState } from "react";

type Customer = {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone: string;
};

type Credit = {
  id: string;
  credit_code: string;
  customer_id: string;
  principal: string;
  interest_rate: string;
  interest_method: string;
  term_months: number;
  issued_on: string;
  maturity_date: string;
  status: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone: string;
};

export default function CreditPage() {
  const [credits, setCredits] = useState<Credit[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const [customerId, setCustomerId] = useState("");
  const [principal, setPrincipal] = useState("");
  const [interestRate, setInterestRate] = useState("12");
  const [interestMethod, setInterestMethod] = useState("reducing");
  const [termMonths, setTermMonths] = useState("12");
  const [issuedOn, setIssuedOn] = useState("");
  async function loadData() {
    try {
      const [creditResponse, customerResponse] = await Promise.all([
        fetch("/api/credit"),
        fetch("/api/customers"),
      ]);

      const creditData = await creditResponse.json();
      const customerData = await customerResponse.json();

      if (!creditResponse.ok || !creditData.success) {
        throw new Error("Unable to load credit records.");
      }

      if (!customerResponse.ok || !customerData.success) {
        throw new Error("Unable to load customers.");
      }

      setCredits(creditData.credits);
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
  const today = new Date();
  const localDate = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000
  )
    .toISOString()
    .slice(0, 10);

  setIssuedOn(localDate);
  loadData();
}, []);

  const amount = Number(principal);
  const rate = Number(interestRate);
  const months = Number(termMonths);

  let monthlyPayment = 0;

  if (
    amount > 0 &&
    rate >= 0 &&
    months > 0 &&
    Number.isInteger(months)
  ) {
    const monthlyRate = rate / 100 / 12;

    if (interestMethod === "flat") {
      monthlyPayment =
        (amount + amount * (rate / 100) * (months / 12)) / months;
    } else if (monthlyRate === 0) {
      monthlyPayment = amount / months;
    } else {
      monthlyPayment =
        (amount * monthlyRate) /
        (1 - Math.pow(1 + monthlyRate, -months));
    }
  }

  async function createCredit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/credit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer_id: customerId,
          principal: amount,
          interest_rate: rate,
          interest_method: interestMethod,
          term_months: months,
          issued_on: issuedOn,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Credit creation failed.");
      }

      setMessage(
        `Credit ${data.credit.credit_code} created successfully! Monthly payment: ${Number(data.monthly_payment).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`
      );

      setCustomerId("");
      setPrincipal("");
      setInterestRate("12");
      setInterestMethod("reducing");
      setTermMonths("12");
      setShowForm(false);

      await loadData();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Credit creation failed."
      );
    } finally {
      setSaving(false);
    }
  }

  const filteredCredits = credits.filter((credit) =>
    [
      credit.credit_code,
      credit.first_name,
      credit.middle_name || "",
      credit.last_name,
      credit.phone,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const totalCredit = credits.reduce(
    (sum, credit) => sum + Number(credit.principal),
    0
  );

  const activeCredits = credits.filter(
    (credit) => credit.status === "active"
  ).length;

  const flatCredits = credits.filter(
    (credit) => credit.interest_method === "flat"
  ).length;

  const reducingCredits = credits.filter(
    (credit) => credit.interest_method === "reducing"
  ).length;

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900 md:p-10">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-slate-500">
              Dashboard / Credit Management
            </p>
            <h1 className="text-3xl font-bold">Credit Management</h1>
            <p className="mt-2 text-slate-500">
              Manage customer loans, interest and repayment schedules.
            </p>
          </div>

          <button
            onClick={() => {
              setShowForm(!showForm);
              setMessage("");
            }}
            className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            + Issue New Credit
          </button>
        </div>

        {message && (
          <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 p-4 text-blue-800">
            {message}
          </div>
        )}

        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Credit Issued" value={`${totalCredit.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB`} color="blue" />
          <StatCard title="Active Loans" value={activeCredits} color="green" />
          <StatCard title="Flat Interest Loans" value={flatCredits} color="purple" />
          <StatCard title="Reducing Balance Loans" value={reducingCredits} color="orange" />
        </section>

        {showForm && (
          <form
            onSubmit={createCredit}
            className="mb-6 rounded-xl bg-white p-6 shadow-sm"
          >
            <h2 className="mb-6 text-xl font-bold">Issue New Credit</h2>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-medium">Select Customer *</label>
                <select
                  required
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full rounded-lg border bg-white p-3"
                >
                  <option value="">Choose a customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.first_name} {customer.middle_name || ""} {customer.last_name} - {customer.phone}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">Credit Amount (ETB) *</label>
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={principal}
                  onChange={(e) => setPrincipal(e.target.value)}
                  placeholder="Enter credit amount"
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">Annual Interest Rate (%) *</label>
                <input
                  required
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={interestRate}
                  onChange={(e) => setInterestRate(e.target.value)}
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">Interest Method *</label>
                <select
                  value={interestMethod}
                  onChange={(e) => setInterestMethod(e.target.value)}
                  className="w-full rounded-lg border bg-white p-3"
                >
                  <option value="reducing">Reducing Balance</option>
                  <option value="flat">Flat Interest</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">Repayment Period (Months) *</label>
                <input
                  required
                  type="number"
                  min="1"
                  max="600"
                  step="1"
                  value={termMonths}
                  onChange={(e) => setTermMonths(e.target.value)}
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">Issue Date *</label>
                <input
                  required
                  type="date"
                  value={issuedOn}
                  onChange={(e) => setIssuedOn(e.target.value)}
                  className="w-full rounded-lg border p-3"
                />
              </div>

            </div>

            <div className="mt-6 rounded-lg bg-blue-50 p-5">
              <h3 className="font-semibold text-blue-900">Estimated Monthly Repayment</h3>
              <p className="mt-2 text-3xl font-bold text-blue-700">
                {monthlyPayment.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })} ETB
              </p>
              <p className="mt-2 text-sm text-blue-800">
                {interestMethod === "flat" ? "Flat interest" : "Reducing balance"} · {termMonths || 0} months · {interestRate || 0}% annual interest
              </p>
              <p className="mt-1 text-xs text-blue-700">
                Estimate only. Final repayment amounts are calculated by the server.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving || customers.length === 0}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Processing..." : "Issue Credit"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border px-6 py-3"
              >
                Cancel
              </button>
            </div>

            {customers.length === 0 && (
              <p className="mt-3 text-sm text-orange-600">
                Register a customer before issuing credit.
              </p>
            )}
          </form>
        )}

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-bold">Credit Records</h2>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search credit or customer..."
              className="w-full rounded-lg border p-3 md:w-80"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-4">Credit Code</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Principal</th>
                  <th className="p-4">Interest</th>
                  <th className="p-4">Method</th>
                  <th className="p-4">Term</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="p-10 text-center text-slate-500">
                      Loading credit records...
                    </td>
                  </tr>
                ) : filteredCredits.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-10 text-center text-slate-500">
                      No credit records found. Issue your first credit.
                    </td>
                  </tr>
                ) : (
                  filteredCredits.map((credit) => (
                    <tr key={credit.id} className="border-t hover:bg-slate-50">
                      <td className="p-4 font-semibold">{credit.credit_code}</td>
                      <td className="p-4 font-medium">
                        {[credit.first_name, credit.middle_name, credit.last_name].filter(Boolean).join(" ")}
                      </td>
                      <td className="p-4">{credit.phone}</td>
                      <td className="p-4">
                        {Number(credit.principal).toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB
                      </td>
                      <td className="p-4">{credit.interest_rate}%</td>
                      <td className="p-4 capitalize">{credit.interest_method}</td>
                      <td className="p-4">{credit.term_months} months</td>
                      <td className="p-4">
                        <span className="rounded-full bg-green-100 px-3 py-1 text-green-700">
                          {credit.status}
                        </span>
                      </td>
<td className="p-4">
  <a
    href={`/credit/${credit.id}`}
    className="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700"
  >
    View Details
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
  value: string | number;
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
      <h2 className="mt-3 text-2xl font-bold">{value}</h2>
      <div className={`mt-3 h-1 w-12 rounded ${colors[color]}`} />
    </div>
  );
}
