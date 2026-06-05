"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

export function ToastFromSearch() {
  const params = useSearchParams();
  const [message, setMessage] = useState("");

  useEffect(() => {
    const toast = params.get("toast");
    const error = params.get("error");
    setMessage(error || toast || "");
    if (toast || error) {
      const timer = window.setTimeout(() => setMessage(""), 4500);
      return () => window.clearTimeout(timer);
    }
  }, [params]);

  useEffect(() => {
    function onToast(event: Event) {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      setMessage(detail?.message || "Something went wrong");
      const timer = window.setTimeout(() => setMessage(""), 4500);
      return () => window.clearTimeout(timer);
    }

    window.addEventListener("dashboard:toast", onToast);
    return () => window.removeEventListener("dashboard:toast", onToast);
  }, []);

  if (!message) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-premium">
      {message}
    </div>
  );
}

export function showDashboardToast(message: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("dashboard:toast", { detail: { message } }));
}
