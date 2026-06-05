"use client";

import Link from "next/link";
import { Bot, Menu, X } from "lucide-react";
import { useState } from "react";

const links = [
  { href: "/register", label: "Get Started", tone: "solid" },
  { href: "/demo", label: "Try Live AI Call", tone: "accent" },
  { href: "/pricing", label: "Pricing", tone: "ghost" },
  { href: "/login", label: "Login", tone: "small" }
] as const;

function navLinkClass(tone: "ghost" | "solid" | "accent" | "small") {
  if (tone === "solid") {
    return "border border-white/10 bg-white px-4 py-2 text-ink shadow-sm hover:bg-champagne";
  }

  if (tone === "accent") {
    return "border border-gold/60 bg-gold px-4 py-2 text-ink shadow-gold/20 hover:bg-champagne";
  }

  if (tone === "small") {
    return "border border-white/10 bg-white/5 px-3 py-1.5 text-white hover:border-white/25 hover:bg-white/10";
  }

  return "border border-white/10 bg-white/5 px-4 py-2 text-white hover:border-white/25 hover:bg-white/10";
}

export function LandingNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-ink/85 text-white shadow-[0_18px_60px_rgba(0,0,0,0.22)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="HB9 AI home">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-gold/40 bg-gold/15 text-gold shadow-inner">
            <Bot className="h-5 w-5" />
          </span>
          <span className="truncate text-base font-bold tracking-normal sm:text-lg">HB9 AI</span>
        </Link>

        <nav className="hidden items-center gap-2 md:flex" aria-label="Primary navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`inline-flex min-h-10 items-center justify-center rounded-2xl text-sm font-semibold transition ${navLinkClass(link.tone)}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white transition hover:bg-white/10 md:hidden"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-white/10 bg-ink/95 px-4 pb-4 pt-3 shadow-2xl md:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col gap-2" aria-label="Mobile primary navigation">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`flex min-h-11 items-center justify-center rounded-2xl text-sm font-semibold transition ${navLinkClass(link.tone)}`}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
