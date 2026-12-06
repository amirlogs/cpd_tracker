"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Leaderboard" },
  { href: "/progress", label: "Progress" },
  { href: "/problems", label: "Problems" },
  { href: "/attendance", label: "Attendance" },
];

/**
 * Top navigation bar for public pages. Hidden on `/admin/*` routes.
 * @param {{ bootcampName: string }} props
 */
export function Navbar({ bootcampName }) {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-30 bg-background border-b border-border">
      <div
        className="mx-auto px-4 md:px-6 h-14 flex items-center justify-between gap-4"
        style={{ maxWidth: "1100px" }}
      >
        <Link
          href="/"
          className="text-[14px] md:text-[16px] font-semibold tracking-tight text-foreground whitespace-nowrap shrink-0"
        >
          {bootcampName}
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-5 md:gap-6 h-full overflow-x-auto no-scrollbar"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex items-center h-full border-b-2 text-[14px] font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/admin/students"
          className="text-[14px] font-medium text-primary hover:underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
        >
          Admin
        </Link>
      </div>
    </header>
  );
}
