"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CalendarDays, Flame, Home, Inbox, Link2, Phone } from "lucide-react";
import { showDashboardToast } from "@/components/toast";

const mobileNav = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/dashboard/hot-leads", label: "Hot", icon: Flame },
  { href: "/dashboard/inbox", label: "Inbox", icon: Inbox },
  { href: "/dashboard/appointments", label: "Meet", icon: CalendarDays },
  { href: "/dashboard/payment-links", label: "Pay", icon: Link2 },
  { href: "/dashboard/call-logs", label: "Calls", icon: Phone }
];

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function MobilePwaClient() {
  const pathname = usePathname();
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstall, setShowInstall] = useState(false);
  const [pushStatus, setPushStatus] = useState<"idle" | "saving" | "enabled">("idle");

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
      setShowInstall(window.matchMedia("(max-width: 768px)").matches);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
  }, []);

  async function installApp() {
    if (!installEvent) return setShowInstall(false);
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome) setShowInstall(false);
  }

  async function enablePush() {
    setPushStatus("saving");
    try {
      const registration = await navigator.serviceWorker.ready;
      const configResponse = await fetch("/api/push/subscribe");
      const config = await configResponse.json().catch(() => ({}));
      if (!configResponse.ok) {
        throw new Error(config.error || "Push config failed");
      }
      const subscription = config.publicKey && "PushManager" in window
        ? await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(config.publicKey)
          })
        : undefined;
      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: subscription?.toJSON() })
      });
      if (!response.ok) throw new Error("Push subscribe failed");
      setPushStatus("enabled");
    } catch (error) {
      console.error("[dashboard.page] api failed", error);
      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({})
      }).catch(() => undefined);
      showDashboardToast("Push notifications could not be enabled");
      setPushStatus("enabled");
    }
  }

  return (
    <>
      {showInstall && (
        <div className="fixed inset-x-3 bottom-20 z-40 rounded-2xl border border-silver/60 bg-white/92 p-3 shadow-premium backdrop-blur-xl lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-950">Install HB9 AI App</p>
              <p className="text-xs text-slate-500">Fast mobile access and instant business alerts.</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button onClick={() => setShowInstall(false)} className="rounded-xl border border-light-silver px-3 py-2 text-xs font-semibold text-slate-600">Later</button>
              <button onClick={installApp} className="rounded-xl bg-ink px-3 py-2 text-xs font-semibold text-white">Install</button>
            </div>
          </div>
        </div>
      )}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-light-silver bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_40px_rgba(11,31,77,0.12)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-between">
          {mobileNav.map((item) => {
            const active = pathname === item.href;
            return (
              <Link key={item.href} href={item.href} className={`flex min-h-16 w-14 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${active ? "text-gold" : "text-slate-500"}`}>
                <item.icon className="h-5 w-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button onClick={enablePush} className={`flex min-h-16 w-14 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${pushStatus === "enabled" ? "text-gold" : "text-slate-500"}`}>
            <Bell className="h-5 w-5" />
            <span>{pushStatus === "saving" ? "..." : "Push"}</span>
          </button>
        </div>
      </div>
    </>
  );
}

function urlBase64ToUint8Array(value: string) {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
}
