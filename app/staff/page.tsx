"use client";

import { useEffect, useState } from "react";

type Staff = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
};
export default function StaffPage() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [showForm, setShowForm] = useState(false);
useEffect(() => {
  async function loadStaff() {
    try {
      const response = await fetch("/api/staff");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error("Failed to load staff records.");
      }

      setStaff(data.staff);
    } catch (error) {
      console.error("Staff loading error:", error);
    }
  }

  loadStaff();
}, []);
  const [form, setForm] = useState({
  full_name: "",
  email: "",
  phone: "",
  role: "cashier",
  password: "",
});

const [editingStaff, setEditingStaff] = useState<string | null>(null);
  const totalStaff = staff.length;
 const activeStaff = staff.filter(
  (person) => person.is_active
).length;

const updateStaffStatus = async (id: string, is_active: boolean) => {
  try {
    const response = await fetch("/api/staff", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ id, is_active }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to update staff status.");
    }

    setStaff((previous) =>
      previous.map((person) =>
        person.id === id ? data.staff : person
      )
    );

    alert(data.message);
  } catch (error) {
    alert(
      error instanceof Error
        ? error.message
        : "Failed to update staff status."
    );
  }
};

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500">
              Dashboard / Staff
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Staff Management
            </h1>
            <p className="mt-2 text-slate-500">
              Manage and monitor your staff members.
            </p>
          </div>

          <button
            onClick={() => setShowForm(!showForm)}
            className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            + Add Staff
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Total Staff</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">
              {totalStaff}
            </h2>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Active Staff</p>
            <h2 className="mt-2 text-3xl font-bold text-green-600">
              {activeStaff}
            </h2>
          </div>
        </div>

        {showForm && (
          <section className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-xl font-bold text-slate-900">
  {editingStaff ? "Edit Staff Member" : "Register New Staff"}
</h2>

            <form
              onSubmit={async (event) => {
  event.preventDefault();

  try {
    const response = await fetch("/api/staff", {
      method: editingStaff ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...form, id: editingStaff }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Staff registration failed.");
    }

    if (editingStaff) {
  setStaff((previous) =>
    previous.map((person) =>
      person.id === data.staff.id ? data.staff : person
    )
  );
} else {
  setStaff((previous) => [data.staff, ...previous]);
}

    setForm({
      full_name: "",
      email: "",
      phone: "",
      role: "cashier",
      password: "",
    });
setEditingStaff(null);
    setShowForm(false);

    alert(
  editingStaff
    ? "Staff updated successfully."
    : "Staff registered successfully."
);
  } catch (error) {
    alert(
      error instanceof Error
        ? error.message
        : "Staff registration failed."
    );
  }
}}
              className="grid grid-cols-1 gap-4 md:grid-cols-2"
            >
              <input
                required
                placeholder="Full Name"
                value={form.full_name}
                onChange={(event) =>
                  setForm({ ...form, full_name: event.target.value })
                }
                className="rounded-lg border p-3"
              />

              <input
                required
                type="email"
                placeholder="Email Address"
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
                className="rounded-lg border p-3"
              />

              <input
                required
                placeholder="Phone Number"
                value={form.phone}
                onChange={(event) =>
                  setForm({ ...form, phone: event.target.value })
                }
                className="rounded-lg border p-3"
              />
<input
  required={!editingStaff}
  type="password"
  placeholder="New password (leave empty to keep current)"
  value={form.password}
  onChange={(event) =>
    setForm({ ...form, password: event.target.value })
  }
  minLength={8}
  className="rounded-lg border p-3"
/>
              <select
                value={form.role}
                onChange={(event) =>
                  setForm({ ...form, role: event.target.value })
                }
                className="rounded-lg border p-3"
              >
                <option value="cashier">Cashier</option>
                <option value="manager">Manager</option>
<option value="auditor">Auditor</option>
                <option value="super_admin">Super Administrator</option>
              </select>

              <div className="flex gap-3 md:col-span-2">
               <button
  type="submit"
  className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white"
>
  {editingStaff ? "Save Changes" : "Register Staff"}
</button>

                <button
                  type="button"
                  onClick={() => {
  setShowForm(false);
  setEditingStaff(null);
  setForm({
    full_name: "",
    email: "",
    phone: "",
    role: "cashier",
    password: "",
  });
}}
                  className="rounded-lg bg-slate-200 px-5 py-3 font-semibold text-slate-700"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="border-b p-6">
            <h2 className="text-xl font-bold text-slate-900">
              Staff Records
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-sm text-slate-600">
                <tr>
                  <th className="p-4">Full Name</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
<th className="p-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {staff.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="p-10 text-center text-slate-500"
                    >
                      No staff members found. Add your first staff member.
                    </td>
                  </tr>
                ) : (
                  staff.map((person) => (
                    <tr key={person.id} className="border-t">
                      <td className="p-4 font-medium">
                        {person.full_name}
                      </td>
                      <td className="p-4">{person.email}</td>
                      <td className="p-4">{person.phone}</td>
                      <td className="p-4 capitalize">{person.role}</td>
                      <td className="p-4">
                       <span
  className={`rounded-full px-3 py-1 ${
    person.is_active
      ? "bg-green-100 text-green-700"
      : "bg-amber-100 text-amber-700"
  }`}
>
  {person.is_active ? "active" : "inactive"}
</span>
                      </td>
<td className="p-4 flex gap-2">
  <button
    onClick={() => {
      setEditingStaff(person.id);
      setForm({
        full_name: person.full_name,
        email: person.email,
        phone: person.phone || "",
        role: person.role,
        password: "",
      });
      setShowForm(true);
    }}
    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
  >
    Edit
  </button>

  <button
    onClick={() => updateStaffStatus(person.id, !person.is_active)}
    className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${
      person.is_active
        ? "bg-red-600 hover:bg-red-700"
        : "bg-green-600 hover:bg-green-700"
    }`}
  >
    {person.is_active ? "Deactivate" : "Activate"}
  </button>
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