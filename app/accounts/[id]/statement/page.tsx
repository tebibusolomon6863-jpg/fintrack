
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";

type Account = {
  id: string;
  account_number: string;
  account_type: string;
  currency: string;
  status: string;
  created_at: string;
  customer_code: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone: string;
  email: string | null;
  address: string | null;
  city: string | null;
};

type Transaction = {
  id: string;
  reference: string;
  transaction_type: string;
  amount: string;
  currency: string;
  payment_method: string | null;
  description: string | null;
  transaction_date: string | null;
};

type StatementData = {
  success: boolean;
  account: Account;
  summary: {
    total_deposits: string;
    total_withdrawals: string;
    balance: string;
  };
  transactions: Transaction[];
};

function AccountStatementContent() {
  const params = useParams();
  const id = params.id as string;

  const [data, setData] = useState<StatementData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadStatement() {
      try {
        const response = await fetch(
          `/api/accounts/${id}/statement`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load statement."
          );
        }

        setData(result);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load statement."
        );
      } finally {
        setLoading(false);
      }
    }

    if (id) loadStatement();
  }, [id]);

  const money = (value: string | number) =>
    Number(value).toLocaleString("en-ET", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatDate = (value: string | null) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <main className="p-10 text-center text-slate-600">
        Loading account statement...
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="p-10 text-center text-red-600">
        {error || "Statement not found."}
      </main>
    );
  }

  const { account, summary, transactions } = data;

  let runningBalance = 0;

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900 md:p-10">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-slate-500">
              Dashboard / Accounts / Statement
            </p>

            <h1 className="text-3xl font-bold">
              Account Statement
            </h1>

            <p className="mt-2 text-slate-500">
              Customer financial transaction statement
            </p>
          </div>

          <div className="flex gap-3">
            <a
              href="/accounts"
              className="rounded-lg border border-slate-300 bg-white px-5 py-3"
            >
              Back
            </a>

            <button
              onClick={() => window.print()}
              className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Print Statement
            </button>
          </div>
        </div>

        {/* Statement Heading */}
        <section className="rounded-xl border-t-4 border-blue-600 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-blue-700">
                FINTRACK
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Financial Management System
              </p>
            </div>

            <div className="text-right">
              <h2 className="text-xl font-bold">
                ACCOUNT STATEMENT
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Generated: {new Date().toLocaleDateString("en-GB")}
              </p>
            </div>
          </div>
        </section>

        {/* Customer and Account Information */}
        <section className="grid grid-cols-1 gap-6 rounded-xl bg-white p-6 shadow-sm md:grid-cols-2">

          <div>
            <h3 className="mb-4 border-b pb-3 font-bold">
              Customer Information
            </h3>

            <Info label="Full Name" value={[
              account.first_name,
              account.middle_name,
              account.last_name,
            ].filter(Boolean).join(" ")} />

            <Info label="Customer Code" value={account.customer_code} />
            <Info label="Phone Number" value={account.phone} />
            <Info label="Email" value={account.email || "-"} />
            <Info label="City" value={account.city || "-"} />
          </div>

          <div>
            <h3 className="mb-4 border-b pb-3 font-bold">
              Account Information
            </h3>

            <Info label="Account Number" value={account.account_number} />
            <Info label="Account Type" value={account.account_type.toUpperCase()} />
            <Info label="Currency" value={account.currency} />
            <Info label="Account Status" value={account.status.toUpperCase()} />
            <Info
              label="Opening Date"
              value={formatDate(account.created_at)}
            />
          </div>
        </section>

        {/* Financial Summary */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <SummaryCard
            title="Total Deposits"
            value={`${money(summary.total_deposits)} ETB`}
            color="green"
          />

          <SummaryCard
            title="Total Withdrawals"
            value={`${money(summary.total_withdrawals)} ETB`}
            color="red"
          />

          <SummaryCard
            title="Current Balance"
            value={`${money(summary.balance)} ETB`}
            color="blue"
          />
        </section>

        {/* Transaction History */}
        <section className="rounded-xl bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">
                Transaction History
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Complete record of posted deposits and withdrawals
              </p>
            </div>

            <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-medium text-blue-700">
              {transactions.length} Transactions
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Reference</th>
                  <th className="p-3">Description</th>
                  <th className="p-3">Type</th>
                  <th className="p-3 text-right">Deposit</th>
                  <th className="p-3 text-right">Withdrawal</th>
                  <th className="p-3 text-right">Balance</th>
                </tr>
              </thead>

              <tbody>
                {transactions.map((transaction) => {
                  const amount = Number(transaction.amount);

                  if (transaction.transaction_type === "deposit") {
                    runningBalance += amount;
                  } else {
                    runningBalance -= amount;
                  }

                  return (
                    <tr key={transaction.id} className="border-t">
                      <td className="whitespace-nowrap p-3">
                        {formatDate(transaction.transaction_date)}
                      </td>

                      <td className="p-3 font-medium">
                        {transaction.reference}
                      </td>

                      <td className="p-3">
                        {transaction.description || transaction.payment_method || "-"}
                      </td>

                      <td className="p-3 capitalize">
                        {transaction.transaction_type}
                      </td>

                      <td className="p-3 text-right text-green-700">
                        {transaction.transaction_type === "deposit"
                          ? money(amount)
                          : "-"}
                      </td>

                      <td className="p-3 text-right text-red-600">
                        {transaction.transaction_type === "withdrawal"
                          ? money(amount)
                          : "-"}
                      </td>

                      <td className="p-3 text-right font-semibold">
                        {money(runningBalance)}
                      </td>
                    </tr>
                  );
                })}

                {transactions.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-12 text-center text-slate-500"
                    >
                      No posted transactions found for this account.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Footer */}
        <footer className="text-center text-sm text-slate-500">
          FinTrack Financial Management System
          <p className="mt-1">
            End of Account Statement
          </p>
        </footer>

        {/* Print Styling */}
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

function Info({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex justify-between gap-4 border-b py-3 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-semibold">{value}</span>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  color,
}: {
  title: string;
  value: string;
  color: string;
}) {
  const colors: Record<string, string> = {
    green: "text-green-700",
    red: "text-red-700",
    blue: "text-blue-700",
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <h2 className={`mt-3 text-2xl font-bold ${colors[color]}`}>
        {value}
      </h2>
    </div>
  );
}

export default function AccountStatementPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading statement...</div>}>
      <AccountStatementContent />
    </Suspense>
  );
}
