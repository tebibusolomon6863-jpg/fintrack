
"use client";

import { useEffect, useState } from "react";

type Customer = {
  id: string;
  customer_code: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone: string;
  email: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  id_type: string | null;
  id_number: string | null;
  status: string;
  created_at: string;
};

const emptyForm = {
  first_name: "",
  middle_name: "",
  last_name: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  region: "",
  id_type: "",
  id_number: "",
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
const [registeredToday, setRegisteredToday] = useState(0);

  async function loadCustomers() {
    try {
      const response = await fetch("/api/customers");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load customers.");
      }

      setCustomers(data.customers);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not load customers."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCustomers();
  }, []);
useEffect(() => {
  const today = new Date().toDateString();

  const count = customers.filter(
    (customer) =>
      new Date(customer.created_at).toDateString() === today
  ).length;

  setRegisteredToday(count);
}, [customers]);
  function updateField(field: keyof typeof emptyForm, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }
function editCustomer(customer: Customer) {
  setForm({
    first_name: customer.first_name,
    middle_name: customer.middle_name || "",
    last_name: customer.last_name,
    phone: customer.phone,
    email: customer.email || "",
    address: customer.address || "",
    city: customer.city || "",
    region: customer.region || "",
    id_type: customer.id_type || "",
    id_number: customer.id_number || "",
  });

  setEditingCustomerId(customer.id);
  setShowForm(true);
  setMessage("");
}
  async function deleteCustomer(id: string) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this customer?"
  );

  if (!confirmed) return;

  setMessage("");

  try {
    const response = await fetch(`/api/customers?id=${id}`, {
      method: "DELETE",
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Customer deletion failed.");
    }

    setCustomers((previous) =>
      previous.filter((customer) => customer.id !== id)
    );

    setMessage("Customer deleted successfully!");
  } catch (error) {
    setMessage(
      error instanceof Error
        ? error.message
        : "Customer deletion failed."
    );
  }
}
async function toggleCustomerStatus(customer: Customer) {
  const newStatus =
    customer.status === "active" ? "inactive" : "active";

  const confirmed = window.confirm(
    `Are you sure you want to ${newStatus === "active" ? "activate" : "deactivate"} this customer?`
  );

  if (!confirmed) return;

  try {
    const response = await fetch("/api/customers", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: customer.id,
        status: newStatus,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Status update failed.");
    }

    setCustomers((previous) =>
      previous.map((item) =>
        item.id === customer.id ? data.customer : item
      )
    );

    setMessage(data.message);
  } catch (error) {
    setMessage(
      error instanceof Error
        ? error.message
        : "Status update failed."
    );
  }
}
async function addCustomer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

  try {
  const response = await fetch(
    editingCustomerId
      ? `/api/customers?id=${editingCustomerId}`
      : "/api/customers",
    {
      method: editingCustomerId ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(form),
    }
  );

  const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Customer registration failed.");
      }

     if (editingCustomerId) {
  setCustomers((previous) =>
    previous.map((customer) =>
      customer.id === data.customer.id ? data.customer : customer
    )
  );
  setMessage("Customer updated successfully!");
} else {
  setCustomers((previous) => [data.customer, ...previous]);
  setMessage("Customer registered successfully!");
}

setForm(emptyForm);
setEditingCustomerId(null);
setShowForm(false);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Customer registration failed."
      );
    } finally {
      setSaving(false);
    }
  }

  const filteredCustomers = customers.filter((customer) =>
    [
      customer.customer_code,
      customer.first_name,
      customer.middle_name || "",
      customer.last_name,
      customer.phone,
      customer.email || "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );



  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm text-slate-500">
              Dashboard / Customers
            </p>
            <h1 className="text-3xl font-bold text-slate-900">
              Customers
            </h1>
            <p className="mt-2 text-slate-500">
              Manage and monitor your customer information.
            </p>
          </div>

                  </div>

        {message && (
          <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 p-4 text-blue-800">
            {message}
          </div>
        )}
<button
  onClick={() => {
    setShowForm(!showForm);
    setMessage("");
    setForm(emptyForm);
    setEditingCustomerId(null);
  }}
  className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
>
  + Add Customer
</button>
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Total Customers</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">
              {customers.length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Registered Today</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">
              {registeredToday}
            </h2>
          </div>
        </div>

        {showForm && (
          <form
            onSubmit={addCustomer}
            className="mb-6 rounded-xl bg-white p-6 shadow-sm"
          >
            <h2 className="mb-6 text-xl font-bold text-slate-900">
  {editingCustomerId ? "Edit Customer" : "Register New Customer"}
</h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <input
                required
                value={form.first_name}
                onChange={(e) => updateField("first_name", e.target.value)}
                placeholder="First Name *"
                className="rounded-lg border p-3"
              />

              <input
                value={form.middle_name}
                onChange={(e) => updateField("middle_name", e.target.value)}
                placeholder="Middle Name"
                className="rounded-lg border p-3"
              />

              <input
                required
                value={form.last_name}
                onChange={(e) => updateField("last_name", e.target.value)}
                placeholder="Last Name *"
                className="rounded-lg border p-3"
              />

              <input
                required
                type="tel"
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="Phone Number *"
                className="rounded-lg border p-3"
              />

              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="Email Address"
                className="rounded-lg border p-3"
              />

              <input
                value={form.address}
                onChange={(e) => updateField("address", e.target.value)}
                placeholder="Street Address"
                className="rounded-lg border p-3"
              />

              <input
                value={form.city}
                onChange={(e) => updateField("city", e.target.value)}
                placeholder="City"
                className="rounded-lg border p-3"
              />

              <input
                value={form.region}
                onChange={(e) => updateField("region", e.target.value)}
                placeholder="Region"
                className="rounded-lg border p-3"
              />

              <select
                value={form.id_type}
                onChange={(e) => updateField("id_type", e.target.value)}
                className="rounded-lg border bg-white p-3"
              >
                <option value="">Select ID Type</option>
                <option value="National ID">National ID</option>
                <option value="Fayda ID">Fayda ID</option>
                <option value="Passport">Passport</option>
                <option value="Driving License">Driving License</option>
                <option value="Other">Other</option>
              </select>

              <input
                value={form.id_number}
                onChange={(e) => updateField("id_number", e.target.value)}
                placeholder="ID Number"
                className="rounded-lg border p-3 md:col-span-2"
              />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              * Required fields
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Customer"}
              </button>

              <button
                type="button"
                onClick={() => {
  setShowForm(false);
  setForm(emptyForm);
  setEditingCustomerId(null);
}}
                className="rounded-lg border px-6 py-3"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-slate-900">
              Customer Records
            </h2>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers..."
              className="w-full rounded-lg border p-3 md:w-72"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-4">Customer Code</th>
                  <th className="p-4">Full Name</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">City</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Registration Date</th>
               <th className="p-4">Actions</th>
</tr>
</thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-slate-500">
                      Loading customers...
                    </td>
                  </tr>
                ) : filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-slate-500">
                      No customers found. Add your first customer.
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((customer) => (
                    <tr key={customer.id} className="border-t">
                      <td className="p-4 font-medium">
                        {customer.customer_code}
                      </td>
                      <td className="p-4 font-semibold">
                        {[
                          customer.first_name,
                          customer.middle_name,
                          customer.last_name,
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      </td>
                      <td className="p-4">{customer.phone}</td>
                      <td className="p-4">{customer.city || "-"}</td>
                      <td className="p-4">
                        <span className="rounded-full bg-green-100 px-3 py-1 text-green-700">
                          {customer.status}
                        </span>
                      </td>
                      <td className="p-4">
                        {new Date(customer.created_at).toLocaleDateString()}
                      </td>
<td className="p-4">
  <div className="flex gap-2">
    <button
      onClick={() => editCustomer(customer)}
      className="rounded-lg bg-blue-100 px-3 py-2 text-blue-700 hover:bg-blue-200"
    >
      Edit
    </button>

    <button
      onClick={() => deleteCustomer(customer.id)}
      className="rounded-lg bg-red-100 px-3 py-2 text-red-700 hover:bg-red-200"
    >
      Delete
    </button>
<button
  onClick={() => toggleCustomerStatus(customer)}
  className={`rounded-lg px-3 py-2 ${
    customer.status === "active"
      ? "bg-amber-100 text-amber-700 hover:bg-amber-200"
      : "bg-green-100 text-green-700 hover:bg-green-200"
  }`}
>
  {customer.status === "active" ? "Deactivate" : "Activate"}
</button>
  </div>
</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </main>
  );
}

