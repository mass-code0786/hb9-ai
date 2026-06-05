"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const steps = ["dialing", "connected", "AI talking", "result"];
const transcript = [
  "AI: Hi, this is HB9 AI calling about your demo request.",
  "Lead: Yes, I want to understand how this works.",
  "AI: We call only consented leads, qualify interest, save transcripts, and trigger follow-ups.",
  "Lead: Please send me the pricing.",
  "AI: Sure, I will send the details and mark you as interested."
];

export function DemoFlow() {
  const [step, setStep] = useState(0);
  const [lines, setLines] = useState<string[]>([]);

  useEffect(() => {
    const stepTimer = window.setInterval(() => setStep((current) => Math.min(current + 1, steps.length - 1)), 1600);
    const lineTimer = window.setInterval(() => setLines((current) => transcript.slice(0, Math.min(current.length + 1, transcript.length))), 900);
    return () => {
      window.clearInterval(stepTimer);
      window.clearInterval(lineTimer);
    };
  }, []);

  return (
    <section className="rounded-2xl border border-white/10 bg-white/10 p-5">
      <p className="font-semibold text-champagne">Calling in progress...</p>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {steps.map((label, index) => (
          <div key={label} className={`rounded-2xl px-3 py-2 text-center text-xs font-semibold transition ${index <= step ? "bg-gold text-ink" : "bg-white/10 text-slate-300"}`}>{label}</div>
        ))}
      </div>
      <div className="mt-5 min-h-48 rounded-2xl bg-slate-950 p-4 text-sm leading-6 text-slate-100">
        {lines.map((line) => <p key={line} className="animate-pulse">{line}</p>)}
      </div>
      {step === steps.length - 1 && (
        <div className="mt-5 rounded-2xl bg-emerald-50 p-4 text-emerald-800">
          <p className="font-bold">Result: interested</p>
          <p className="mt-1 text-sm">The demo lead requested pricing. A follow-up is ready.</p>
          <Link href="/register?plan=premium" className="mt-4 inline-flex rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Buy HB9 AI License</Link>
        </div>
      )}
    </section>
  );
}
