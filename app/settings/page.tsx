
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type OrganizationSettings = {
  organization_name: string;
  address: string;
  phone: string;
  email: string;
};

export default function SettingsPage() {
  const router = useRouter();

  const [settings, setSettings] = useState<OrganizationSettings>({
    organization_name: "",
    address: "",
    phone: "",
    email: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadSettings() {
      try {
        const response = await fetch("/api/settings");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load settings.");
        }

        setSettings({
          organization_name: data.settings?.organization_name || "",
          address: data.settings?.address || "",
          phone: data.settings?.phone || "",
          email: data.settings?.email || "",
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load settings."
        );
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  async function saveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settings),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save settings.");
      }

      setMessage("Organization settings saved successfully.");
      setSettings({
        organization_name: data.settings.organization_name || "",
        address: data.settings.address || "",
        phone: data.settings.phone || "",
        email: data.settings.email || "",
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save settings."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="p-8">Loading settings...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-100 p-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              System Settings
            </h1>
            <p className="mt-2 text-slate-500">
              Manage your FinTrack organization information.
            </p>
          </div>

          <button
            onClick={() => router.push("/")}
            className="rounded-lg bg-slate-800 px-5 py-3 text-white hover:bg-slate-700"
          >
            Back to Dashboard
          </button>
        </div>

        <form
          onSubmit={saveSettings}
          className="rounded-xl bg-white p-6 shadow-sm"
        >
          <h2 className="mb-5 text-xl font-semibold text-slate-800">
            Organization Settings
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Organization Name
              </label>
              <input
                required
                value={settings.organization_name}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    organization_name: e.target.value,
                  })
                }
                className="w-full rounded-lg border p-3"
                placeholder="Organization name"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Phone Number
              </label>
              <input
                value={settings.phone}
                onChange={(e) =>
                  setSettings({ ...settings, phone: e.target.value })
                }
                className="w-full rounded-lg border p-3"
                placeholder="Phone number"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                value={settings.email}
                onChange={(e) =>
                  setSettings({ ...settings, email: e.target.value })
                }
                className="w-full rounded-lg border p-3"
                placeholder="Email address"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Address
              </label>
              <input
                value={settings.address}
                onChange={(e) =>
                  setSettings({ ...settings, address: e.target.value })
                }
                className="w-full rounded-lg border p-3"
                placeholder="Organization address"
              />
            </div>
          </div>

          {message && (
            <p className="mt-5 rounded-lg bg-green-100 p-3 text-green-700">
              {message}
            </p>
          )}

          {error && (
            <p className="mt-5 rounded-lg bg-red-100 p-3 text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="mt-6 rounded-lg bg-emerald-600 px-6 py-3 font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Organization Settings"}
          </button>
        </form>

        <div className="mt-6 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">
            System Information
          </h2>
          <p className="mt-2 text-slate-600">
            FinTrack Financial Management System
          </p>
          <p className="mt-2 text-slate-600">Currency: Ethiopian Birr (ETB)</p>
          <p className="mt-2 text-slate-600">Version: 1.0</p>
        </div>
      </div>
    </div>
  );
}
