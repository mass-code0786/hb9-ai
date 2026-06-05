export function money(cents: number) {
  return `$${Math.round(cents / 100).toLocaleString("en-US")}`;
}

export function percent(part: number, total: number) {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

export function roi(revenueCents: number, costCents: number) {
  return costCents > 0 ? Math.round(((revenueCents - costCents) / costCents) * 100) : 0;
}

export function replayExplanation(outcome?: string | null, transcript?: string | null) {
  const text = `${outcome || ""} ${transcript || ""}`.toLowerCase();
  if (text.includes("converted") || text.includes("book") || text.includes("yes") || text.includes("interested")) {
    return "Conversion happened because the buyer showed intent, the agent handled timing clearly, and the close asked for a concrete next step.";
  }
  if (text.includes("price") || text.includes("expensive")) return "Price friction was not bridged with ROI proof or a lower-risk next step.";
  if (text.includes("busy") || text.includes("later")) return "The call lost momentum after a timing objection and needed a tighter callback commitment.";
  if (text.includes("no") || text.includes("not interested")) return "The opening did not connect the offer to an urgent business problem quickly enough.";
  return "The call needs stronger qualification, clearer value proof, and a specific close.";
}

export function highlightTranscriptLines(transcript?: string | null) {
  const fallback = ["AI: What is your biggest sales follow-up bottleneck?", "Lead: We miss callbacks after ad leads.", "AI: I can help you call every fresh lead instantly."];
  const lines = (transcript || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const important = lines.filter((line) => /yes|interested|price|busy|callback|demo|book|not interested|problem|need/i.test(line));
  return (important.length ? important : lines).slice(0, 4).concat(fallback).slice(0, 4);
}

export function performanceScore(input: { leadQuality: number; conversionRate: number; followUpSpeed: number }) {
  const score = Math.round(input.leadQuality * 0.35 + input.conversionRate * 0.4 + input.followUpSpeed * 0.25);
  return Math.max(0, Math.min(100, score));
}

export function scoreLabel(score: number) {
  if (score >= 80) return "Scale budget";
  if (score >= 60) return "Improve follow-up";
  if (score >= 40) return "Fix script";
  return "Run recovery campaign";
}
