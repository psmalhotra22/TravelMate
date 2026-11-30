
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  UserRound,
  Wallet,
  Info,
  ShieldCheck,
  LogOut,
  Mail,
  LockKeyhole,
  Save,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { supabase } from "../../../lib/supabase";
import {
  DEFAULT_SETTINGS,
  getAppSettings,
  saveAppSettings,
  type AppSettings,
} from "../../../lib/app-settings";

export default function SettingsPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [rateInput, setRateInput] = useState("5");
  const [limitInput, setLimitInput] = useState("3000");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingEmail, setUpdatingEmail] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadAccount = useCallback(async () => {
    const { data, error: authError } = await supabase.auth.getUser();

    if (authError || !data.user) {
      router.replace("/login");
      return;
    }

    setEmail(data.user.email ?? "");
    setNewEmail(data.user.email ?? "");
  }, [router]);

  
useEffect(() => {
  const frame = requestAnimationFrame(() => {
    const savedSettings = getAppSettings();

    setSettings(savedSettings);
    setRateInput(String(savedSettings.ratePerKm));
    setLimitInput(String(savedSettings.monthlyLimit));
    setLoading(false);

    void loadAccount();
  });

  return () => cancelAnimationFrame(frame);
}, [loadAccount]);


  const clearMessages = () => {
    setMessage("");
    setError("");
  };

  const handleSavePreferences = () => {
    clearMessages();

    const rate = Number(rateInput);
    const limit = Number(limitInput);

    if (!Number.isFinite(rate) || rate <= 0) {
      setError("Enter a valid reimbursement rate greater than zero.");
      return;
    }

    if (!Number.isFinite(limit) || limit < 0) {
      setError("Enter a valid monthly allowance (zero or greater).");
      return;
    }

    const updated: AppSettings = {
      ratePerKm: rate,
      monthlyLimit: limit,
    };

    try {
      saveAppSettings(updated);
      setSettings(updated);
      setMessage("Travel preferences saved successfully.");
    } catch {
      setError("Unable to save preferences in this browser.");
    }
  };

  const handleUpdateEmail = async () => {
    clearMessages();

    const value = newEmail.trim();

    if (!value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (value.toLowerCase() === email.toLowerCase()) {
      setError("This is already your current email address.");
      return;
    }

    setUpdatingEmail(true);

    const { error: updateError } = await supabase.auth.updateUser({
      email: value,
    });

    setUpdatingEmail(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setMessage(
      "Email update requested. Check your inbox and follow Supabase's confirmation instructions."
    );
  };

  const handleUpdatePassword = async () => {
    clearMessages();

    if (newPassword.length < 6) {
      setError("Your new password must contain at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setUpdatingPassword(true);

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    setUpdatingPassword(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setMessage("Password updated successfully.");
  };

  const handleLogout = async () => {
    clearMessages();
    setLoggingOut(true);

    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      setLoggingOut(false);
      setError(logoutError.message);
      return;
    }

    router.replace("/login");
    router.refresh();
  };

  const handleResetPreferences = () => {
    setRateInput(String(DEFAULT_SETTINGS.ratePerKm));
    setLimitInput(String(DEFAULT_SETTINGS.monthlyLimit));
    saveAppSettings(DEFAULT_SETTINGS);
    setSettings(DEFAULT_SETTINGS);
    setMessage("Default preferences restored.");
    setError("");
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 text-slate-500">
        <LoaderCircle className="animate-spin" size={22} />
        Loading settings...
      </div>
    );
  }

  return (
    <main className="settings-page">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Manage your TravelMate account and preferences.
        </p>
      </div>

      {message && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
          <CheckCircle2 size={19} className="shrink-0" />
          {message}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          <AlertCircle size={19} className="shrink-0" />
          {error}
        </div>
      )}

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Account
        </h2>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950">
              <UserRound size={22} />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Account Information
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Your currently authenticated account.
              </p>
            </div>
          </div>

          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Current email
          </label>
          <input
            value={email}
            readOnly
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center gap-3">
            <Mail className="text-blue-600" size={22} />
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Change Email
            </h3>
          </div>

          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            New email address
          </label>
          <input
            type="email"
            value={newEmail}
            onChange={(event) => setNewEmail(event.target.value)}
            placeholder="Enter new email"
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />

          <button
            type="button"
            onClick={handleUpdateEmail}
            disabled={updatingEmail}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {updatingEmail && <LoaderCircle className="animate-spin" size={17} />}
            Update Email
          </button>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Supabase may require confirmation through your email inbox before the change takes effect.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center gap-3">
            <LockKeyhole className="text-purple-600" size={22} />
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Change Password
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                New password
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-purple-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Confirm new password
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-purple-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleUpdatePassword}
            disabled={updatingPassword}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {updatingPassword && <LoaderCircle className="animate-spin" size={17} />}
            Update Password
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Travel Preferences
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 inline-flex rounded-xl bg-emerald-50 p-3 text-emerald-600 dark:bg-emerald-950">
              <Wallet size={22} />
            </div>
            <label className="mb-2 block text-sm font-semibold text-slate-900 dark:text-white">
              Reimbursement Rate (₹ / KM)
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={rateInput}
              onChange={(event) => setRateInput(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-xl font-bold text-emerald-600 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 inline-flex rounded-xl bg-purple-50 p-3 text-purple-600 dark:bg-purple-950">
              <Wallet size={22} />
            </div>
            <label className="mb-2 block text-sm font-semibold text-slate-900 dark:text-white">
              Monthly Allowance (₹)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={limitInput}
              onChange={(event) => setLimitInput(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-xl font-bold text-purple-600 outline-none focus:border-purple-500 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSavePreferences}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <Save size={18} />
            Save Preferences
          </button>

          <button
            type="button"
            onClick={handleResetPreferences}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw size={17} />
            Restore Defaults
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Current saved rate: ₹{settings.ratePerKm} per KM · Monthly limit: ₹{settings.monthlyLimit.toLocaleString("en-IN")}
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Application
        </h2>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="rounded-xl bg-amber-50 p-3 text-amber-600 dark:bg-amber-950">
            <Info size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              TravelMate
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Personal Travel Expense Manager.
            </p>
          </div>
          <ShieldCheck className="text-emerald-500" size={22} />
        </div>
      </section>

      <section className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm dark:border-red-900 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Sign out of TravelMate
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Securely end your current session on this device.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
          >
            {loggingOut ? (
              <LoaderCircle className="animate-spin" size={18} />
            ) : (
              <LogOut size={18} />
            )}
            Logout
          </button>
        </div>
      </section>

      <p className="border-t border-slate-200 pt-5 text-center text-xs text-slate-400 dark:border-slate-800">
        TravelMate · Manage your journeys smarter.
      </p>
    </main>
  );
}
