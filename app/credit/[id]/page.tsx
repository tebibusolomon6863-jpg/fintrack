
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";

type Credit = {
  id: string;
  credit_code: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone: string;
  principal: string;
  interest_rate: string;
  interest_method: string;
  term_months: number;
  issued_on: string;
  maturity_date: string;
  status: string;
};

type Schedule = {
  installment_no: number;
  due_date: string;
  principal_due: string;
  interest_due: string;
  amount_paid: string;
  status: string;
};

type Payment = {
  reference: string;
  amount: string;
  payment_method: string;
  created_at: string;
  description: string;
};

function CreditDetailsContent() {
  const params = useParams();
  const id = params.id as string;

  const [credit, setCredit] = useState<Credit | null>(null);
  const [schedule, setSchedule] = useState<Schedule[]>([]);
  const [history, setHistory] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDetails() {
      try {
        const creditResponse = await fetch("/api/credit");
        const creditData = await creditResponse.json();

        if (!creditResponse.ok || !creditData.success) {
          throw new Error("Unable to load credit information.");
        }

        const selectedCredit = creditData.credits.find(
          (item: Credit) => item.id === id
        );

        if (!selectedCredit) {
          throw new Error("Credit account not found.");
        }

        setCredit(selectedCredit);

        const repaymentResponse = await fetch(
          `/api/repayments?credit_id=${id}`
        );

        const repaymentData = await repaymentResponse.json();

        if (!repaymentResponse.ok || !repaymentData.success) {
          throw new Error("Unable to load repayment information.");
        }

        setSchedule(repaymentData.schedule);
        setHistory(repaymentData.history);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    if (id) loadDetails();
  }, [id]);

  const money = (value: number) =>
    `${value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ETB`;

  const principal = Number(credit?.principal || 0);

  const totalScheduled = schedule.reduce(
    (sum, item) =>
      sum + Number(item.principal_due) + Number(item.interest_due),
    0
  );

  const totalRepaid = schedule.reduce(
    (sum, item) => sum + Number(item.amount_paid),
    0
  );

  const outstanding = Math.max(0, totalScheduled - totalRepaid);

  const progress =
    totalScheduled > 0
      ? Math.min(100, (totalRepaid / totalScheduled) * 100)
      : 0;

 const formatDate = (date: string) => {
  if (!date) return "-";

  const cleanDate = date.slice(0, 10);
  const [year, month, day] = cleanDate.split("-");

  return `${day}/${month}/${year}`;
};

  if (loading) {
    return (
      <div className="p-8 text-slate-600">
        Loading credit details...
      </div>
    );
  }

  if (error || !credit) {
    return (
      <div className="p-8">
        <p className="text-red-600">{error || "Credit account not found."}</p>
        <a href="/credit" className="mt-4 inline-block text-blue-600">
          Back to Credit Management
        </a>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-7xl space-y-6">

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">
              Dashboard / Credit / Credit Details
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Credit Account Details
            </h1>
            <p className="mt-1 text-slate-600">
              {credit.credit_code}
            </p>
          </div>

          <div className="flex gap-3">
            <a
              href="/credit"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-700"
            >
              Back
            </a>
            <button
              onClick={() => window.print()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Print Statement
            </button>
          </div>
        </div>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">
              Customer Information
            </h2>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-sm capitalize text-slate-700">
              {credit.status}
            </span>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-sm text-slate-500">Full Name</p>
              <p className="font-semibold text-slate-900">
                {[credit.first_name, credit.middle_name, credit.last_name]
                  .filter(Boolean)
                  .join(" ")}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Phone Number</p>
              <p className="font-semibold text-slate-900">{credit.phone}</p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Credit Code</p>
              <p className="font-semibold text-slate-900">
                {credit.credit_code}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Interest Method</p>
              <p className="font-semibold capitalize text-slate-900">
                {credit.interest_method}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Issue Date</p>
              <p className="font-semibold text-slate-900">
                {formatDate(credit.issued_on)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Maturity Date</p>
              <p className="font-semibold text-slate-900">
                {formatDate(credit.maturity_date)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Annual Interest Rate</p>
              <p className="font-semibold text-slate-900">
                {Number(credit.interest_rate).toFixed(2)}%
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Loan Term</p>
              <p className="font-semibold text-slate-900">
                {credit.term_months} months
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard title="Original Principal" value={money(principal)} />
          <SummaryCard title="Total Scheduled" value={money(totalScheduled)} />
          <SummaryCard title="Total Repaid" value={money(totalRepaid)} />
          <SummaryCard title="Remaining Balance" value={money(outstanding)} />
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">
              Repayment Progress
            </h2>
            <span className="font-bold text-blue-600">
              {progress.toFixed(1)}%
            </span>
          </div>

          <div className="mt-4 h-4 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-3 flex justify-between text-sm text-slate-500">
            <span>Paid: {money(totalRepaid)}</span>
            <span>Remaining: {money(outstanding)}</span>
          </div>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            Installment Schedule
          </h2>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-3">No.</th>
                  <th className="p-3">Due Date</th>
                  <th className="p-3">Principal</th>
                  <th className="p-3">Interest</th>
                  <th className="p-3">Total Due</th>
                  <th className="p-3">Amount Paid</th>
                  <th className="p-3">Balance</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>

              <tbody>
                {schedule.map((item) => {
                  const due =
                    Number(item.principal_due) + Number(item.interest_due);
                  const balance = Math.max(0, due - Number(item.amount_paid));

                  return (
                    <tr
                      key={item.installment_no}
                      className="border-b border-slate-100"
                    >
                      <td className="p-3">{item.installment_no}</td>
                      <td className="p-3">{formatDate(item.due_date)}</td>
                      <td className="p-3">{money(Number(item.principal_due))}</td>
                      <td className="p-3">{money(Number(item.interest_due))}</td>
                      <td className="p-3 font-semibold">{money(due)}</td>
                      <td className="p-3">{money(Number(item.amount_paid))}</td>
                      <td className="p-3">{money(balance)}</td>
                      <td className="p-3">
                        <span className="rounded-full bg-slate-100 px-3 py-1 capitalize text-slate-700">
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            Payment History
          </h2>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-3">Reference</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Payment Method</th>
                </tr>
              </thead>

              <tbody>
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-slate-500">
                      No payments recorded yet.
                    </td>
                  </tr>
                ) : (
                  history.map((payment) => (
                    <tr
                      key={payment.reference}
                      className="border-b border-slate-100"
                    >
                      <td className="p-3 font-semibold">
                        {payment.reference}
                      </td>
                      <td className="p-3">
                        {new Date(payment.created_at).toLocaleString()}
                      </td>
                      <td className="p-3 font-semibold">
                        {money(Number(payment.amount))}
                      </td>
                      <td className="p-3 capitalize">
                        {payment.payment_method?.replace("_", " ")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="text-center text-sm text-slate-500">
          FinTrack Financial Management System
        </footer>
<style jsx global>{`
  @media print {
    @page {
      size: A4 landscape;
      margin: 12mm;
    }

    body {
      background: white !important;
      color: black !important;
    }

    button,
    a {
      display: none !important;
    }

    main {
      background: white !important;
      padding: 0 !important;
    }

    section {
      box-shadow: none !important;
      break-inside: auto;
    }

    table {
      width: 100% !important;
      border-collapse: collapse !important;
      font-size: 9px !important;
    }

    th,
    td {
      border: 1px solid #ddd !important;
      padding: 6px !important;
      color: black !important;
    }

    tr {
      break-inside: avoid;
    }
  }
`}</style>
      </div>
    </main>
  );
}

function SummaryCard({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
export default function CreditDetailsPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading credit details...</div>}>
      <CreditDetailsContent />
    </Suspense>
  );
}
