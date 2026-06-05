"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { showDashboardToast } from "@/components/toast";

export function StartCampaignButton({ campaignId, compact = false }: { campaignId: string; compact?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function start() {
    if (!window.confirm("Start this campaign? Only consented leads not on DND will be queued.")) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/start`, { method: "POST" });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        showDashboardToast(data.error || "Campaign could not be started");
        return;
      }

      const summary = data.summary || data;
      window.alert(
        [
          "Campaign start summary",
          `Total selected leads: ${summary.totalSelectedLeads ?? 0}`,
          `Consent leads: ${summary.consentLeads ?? 0}`,
          `DND skipped: ${summary.dndSkipped ?? 0}`,
          `Duplicate skipped: ${summary.duplicateSkipped ?? 0}`,
          `Queued leads: ${summary.queuedLeads ?? 0}`
        ].join("\n")
      );
      router.refresh();
    } catch (error) {
      console.error("[dashboard.page] api failed", error);
      showDashboardToast("Campaign could not be started");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={start}
      disabled={loading}
      className={compact ? "rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-60" : "w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"}
    >
      {loading ? "Starting..." : "Start"}
    </button>
  );
}
