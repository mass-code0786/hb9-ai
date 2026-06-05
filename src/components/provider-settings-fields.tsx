"use client";

import { useState } from "react";
import { StatusBadge } from "@/components/ui";
import type { ProviderMode } from "@/lib/provider-config";

type KeyField = {
  name: string;
  label: string;
  type?: string;
  placeholder: string;
};

const fields: KeyField[] = [
  { name: "openAiApiKey", label: "OpenAI API Key", type: "password", placeholder: "sk-..." },
  { name: "twilioAccountSid", label: "Twilio Account SID", placeholder: "AC..." },
  { name: "twilioAuthToken", label: "Twilio Auth Token", type: "password", placeholder: "Twilio auth token" },
  { name: "twilioPhoneNumber", label: "Twilio Phone Number", placeholder: "+1xxxxxxxxxx" },
  { name: "whatsappAccessToken", label: "WhatsApp Access Token", type: "password", placeholder: "WhatsApp access token" },
  { name: "whatsappPhoneNumberId", label: "WhatsApp Phone Number ID", placeholder: "Phone number ID" },
  { name: "smtpHost", label: "SMTP Host", placeholder: "smtp.gmail.com" },
  { name: "smtpPort", label: "SMTP Port", placeholder: "587" },
  { name: "smtpUser", label: "SMTP User", placeholder: "your_email@gmail.com" },
  { name: "smtpPassword", label: "SMTP Password", type: "password", placeholder: "SMTP app password" }
  ,{ name: "razorpayKeyId", label: "Razorpay Key ID", placeholder: "rzp_..." }
  ,{ name: "razorpayKeySecret", label: "Razorpay Key Secret", type: "password", placeholder: "Razorpay secret" }
  ,{ name: "otherProviderSettings", label: "Other Provider Settings", type: "password", placeholder: "Provider configuration" }
];

const tests = [
  { provider: "openai", label: "Test OpenAI", keys: ["openAiApiKey"] },
  { provider: "twilio", label: "Test Twilio", keys: ["twilioAccountSid", "twilioAuthToken", "twilioPhoneNumber"] },
  { provider: "smtp", label: "Test SMTP", keys: ["smtpHost", "smtpPort", "smtpUser", "smtpPassword"] },
  { provider: "whatsapp", label: "Test WhatsApp", keys: ["whatsappAccessToken", "whatsappPhoneNumberId"] }
] as const;

export function ProviderSettingsFields({
  initialMode,
  keyMap,
  testedProvider,
  testedStatus
}: {
  initialMode: ProviderMode;
  keyMap: Record<string, string>;
  testedProvider?: string;
  testedStatus?: string;
}) {
  const [mode, setMode] = useState<ProviderMode>(initialMode);

  function statusFor(provider: string, requiredKeys: readonly string[]) {
    if (requiredKeys.some((key) => !keyMap[key])) return "Missing";
    if (provider === testedProvider) {
      if (testedStatus === "connected") return "Connected";
      if (testedStatus === "failed") return "Failed";
      if (testedStatus === "missing") return "Missing";
    }
    return "Not tested";
  }

  function tone(status: string) {
    if (status === "Connected") return "green";
    if (status === "Failed" || status === "Missing") return "red";
    return "slate";
  }

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <p className="font-semibold">Provider settings</p>
      <p className="mt-1 text-sm text-slate-500">Your keys are encrypted and used only for your campaigns.</p>
      <select
        name="providerMode"
        value={mode}
        onChange={(event) => setMode(event.target.value as ProviderMode)}
        className="mt-4 w-full rounded-2xl border px-4 py-3 text-sm"
      >
        <option value="zenith_managed">HB9 managed</option>
        <option value="bring_your_own_keys">Bring your own keys</option>
      </select>

      {mode === "bring_your_own_keys" && (
        <div className="mt-4 grid gap-3">
          {fields.map((field) => (
            <label key={field.name} className="block">
              <span className="text-xs font-semibold text-slate-600">{field.label}</span>
              <input
                name={field.name}
                type={field.type || "text"}
                placeholder={`${field.placeholder} (${keyMap[field.name] || "not set"})`}
                className="mt-1 w-full rounded-2xl border px-4 py-3 text-sm"
              />
            </label>
          ))}
        </div>
      )}

      <div className="mt-5 grid gap-2">
        {tests.map((test) => {
          const status = statusFor(test.provider, test.keys);
          return (
            <div key={test.provider} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3">
              <StatusBadge tone={tone(status)}>{status}</StatusBadge>
              <button
                formAction="/api/settings/providers/test"
                name="provider"
                value={test.provider}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
              >
                {test.label}
              </button>
            </div>
          );
        })}
      </div>

      <button className="mt-4 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Save provider settings</button>
    </section>
  );
}
