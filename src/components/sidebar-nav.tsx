"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import {
  BarChart3,
  Bell,
  Bot,
  CalendarDays,
  CreditCard,
  Coins,
  DollarSign,
  Link2,
  BookOpen,
  MessagesSquare,
  FileAudio,
  Headphones,
  FileCheck2,
  GitBranch,
  ListChecks,
  Home,
  ClipboardList,
  Inbox,
  Flame,
  Megaphone,
  MonitorPlay,
  MessageSquare,
  PhoneOff,
  FileText,
  Radar,
  Repeat,
  Settings,
  ShieldCheck,
  SplitSquareHorizontal,
  Trophy,
  UserPlus,
  Users
} from "lucide-react";
import type { dashboardNav } from "@/lib/navigation";

type NavItem = (typeof dashboardNav)[number];
type IconName = NavItem["icon"];

const icons: Record<IconName, React.ComponentType<{ className?: string }>> = {
  "bar-chart-3": BarChart3,
  bell: Bell,
  bot: Bot,
  "calendar-days": CalendarDays,
  "credit-card": CreditCard,
  coins: Coins,
  "dollar-sign": DollarSign,
  "link-2": Link2,
  "book-open": BookOpen,
  "messages-square": MessagesSquare,
  "file-audio": FileAudio,
  headphones: Headphones,
  "file-check-2": FileCheck2,
  "git-branch": GitBranch,
  "list-checks": ListChecks,
  home: Home,
  "clipboard-list": ClipboardList,
  inbox: Inbox,
  flame: Flame,
  megaphone: Megaphone,
  "monitor-play": MonitorPlay,
  "message-square": MessageSquare,
  "phone-off": PhoneOff,
  "file-text": FileText,
  radar: Radar,
  repeat: Repeat,
  settings: Settings,
  "shield-check": ShieldCheck,
  "split-square-horizontal": SplitSquareHorizontal,
  trophy: Trophy,
  "user-plus": UserPlus,
  users: Users
};

export function SidebarNav({ nav }: { nav: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="mt-8 space-y-1">
      {nav.map((item) => {
        const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
        const Icon = icons[item.icon];
        return (
          <Link
            key={item.href}
            href={item.href}
            className={clsx(
              "group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium text-white/78 transition",
              "hover:bg-white/10 hover:text-white hover:shadow-[0_0_26px_rgba(21,101,255,0.35)]",
              isActive && "bg-royal/24 text-white ring-1 ring-royal/55 shadow-[0_0_34px_rgba(21,101,255,0.45)]"
            )}
          >
            <Icon className={clsx("h-4 w-4 text-white transition", isActive ? "drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]" : "opacity-90")} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
