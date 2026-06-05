"use client";

import { useState } from "react";
import { showDashboardToast } from "@/components/toast";

export function VoicePreviewButton({ agentId }: { agentId: string }) {
  const [status, setStatus] = useState("Preview Voice");

  return (
    <button
      type="button"
      onClick={async () => {
        setStatus("Generating...");
        try {
          const response = await fetch(`/api/voice/preview?agentId=${agentId}`);
          const data = await response.json().catch(() => ({})) as { audioUrl?: string; error?: string };
          if (!response.ok || data.error) {
            const message = data.error || "Preview blocked";
            setStatus(message);
            showDashboardToast(message);
            return;
          }
          setStatus(data.audioUrl ? "Mock preview ready" : "Preview ready");
        } catch (error) {
          console.error("[dashboard.page] api failed", error);
          setStatus("Preview blocked");
          showDashboardToast("Voice preview failed");
        }
      }}
      className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-gold"
    >
      {status}
    </button>
  );
}
