"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin/students", label: "Students" },
  { href: "/admin/problems", label: "Problems & Assignments" },
  { href: "/admin/attendance", label: "Attendance" },
  { href: "/admin/sync", label: "Sync" },
];

/**
 * Left sidebar for admin pages, with a compact mobile top bar.
 * @param {{ bootcampName: string }} props
 */
export function AdminSidebar({ bootcampName }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <>
      <aside
        aria-label="Admin sidebar"
        className="hidden md:flex md:flex-col w-60 shrink-0 bg-background border-r border-border min-h-screen p-4 justify-between"
      >
        <div className="flex flex-col gap-6">
          <div className="px-2 pt-1">
            <Link
              href="/"
              className="text-[16px] font-semibold tracking-tight text-foreground whitespace-nowrap"
            >
              {bootcampName}
            </Link>
          </div>

          <nav aria-label="Admin sections" className="flex flex-col gap-0.5">
            {ADMIN_NAV.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "px-2.5 py-1.5 rounded-md text-[14px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-surface-container text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-surface-low"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-border px-2 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="text-[12px] font-medium text-primary hover:underline"
          >
            Public site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="text-[12px] font-medium text-muted-foreground hover:text-foreground"
          >
            Logout
          </button>
        </div>
      </aside>

      <header className="md:hidden sticky top-0 z-30 bg-background border-b border-border px-4 h-14 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="text-[14px] font-semibold text-foreground whitespace-nowrap"
        >
          {bootcampName}
        </Link>
        <nav
          aria-label="Mobile admin sections"
          className="flex items-center gap-3 overflow-x-auto text-[12px] font-medium"
        >
          {ADMIN_NAV.map((item) => {
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap py-1 border-b-2",
                  active
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground"
                )}
              >
                {item.label.split(" ")[0]}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={handleLogout}
            className="text-muted-foreground hover:text-foreground whitespace-nowrap"
          >
            Logout
          </button>
        </nav>
      </header>
    </>
  );
}
