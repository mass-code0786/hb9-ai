"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Mode = "login" | "register";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());

    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json().catch(() => ({}));
      setLoading(false);

      if (!res.ok) {
        setError(data.error || "Unable to continue");
        return;
      }

      router.push(data.redirectTo || "/dashboard");
      router.refresh();
    } catch (error) {
      console.error("[dashboard.page] api failed", error);
      setError("Unable to continue");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {mode === "register" && (
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Name</span>
          <input name="name" required className="zenith-input" />
        </label>
      )}
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Email</span>
        <input name="email" type="email" required className="zenith-input" />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Password</span>
        <input name="password" type="password" required minLength={8} className="zenith-input" />
      </label>
      {mode === "register" && (
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Organization</span>
          <input name="organizationName" required className="zenith-input" />
        </label>
      )}
      {error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <button disabled={loading} className="zenith-button w-full">
        {loading ? "Please wait..." : mode === "login" ? "Login" : "Create account"}
      </button>
      <div className="flex items-center justify-between text-sm">
        <Link className="font-medium text-slate-600 hover:text-royal" href="/forgot-password">
          Forgot password?
        </Link>
        <Link className="font-medium text-royal hover:text-ink" href={mode === "login" ? "/register" : "/login"}>
          {mode === "login" ? "Register" : "Login"}
        </Link>
      </div>
    </form>
  );
}
