"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, LayoutGrid, ListChecks, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Standings", Icon: Trophy },
  { href: "/progress", label: "Progress", Icon: LayoutGrid },
  { href: "/problems", label: "Problems", Icon: ListChecks },
  { href: "/attendance", label: "Attendance", Icon: CalendarCheck },
];

/**
 * Fixed mobile-only bottom tab bar (< 768px).
 */
export function BottomTabBar() {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-hairline grid grid-cols-4 pb-[env(safe-area-inset-bottom)]"
    >
      {ITEMS.map((item) => {
        const active =
          item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
        const Icon = item.Icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "h-14 flex flex-col items-center justify-center gap-1 border-t-2 text-[12px] transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink",
              active
                ? "border-ink text-ink font-medium"
                : "border-transparent text-muted-text"
            )}
          >
            <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
