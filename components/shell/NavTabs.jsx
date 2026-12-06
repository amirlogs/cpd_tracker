"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Standings" },
  { href: "/progress", label: "Progress" },
  { href: "/problems", label: "Problems" },
  { href: "/attendance", label: "Attendance" },
];

/**
 * Desktop top navigation tabs (Standings, Problems, Attendance).
 */
export function NavTabs() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="hidden md:flex items-center gap-6 h-full ml-[22px]"
    >
      {TABS.map((tab) => {
        const active =
          tab.href === "/" ? pathname === "/" : pathname?.startsWith(tab.href);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex items-center h-14 border-b-2 text-[14px] whitespace-nowrap transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink rounded-t-[4px]",
              active
                ? "border-ink text-ink font-medium"
                : "border-transparent text-muted-text hover:text-ink"
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
