"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const ADMIN_LINKS = [
  { href: "/admin/students", label: "Students" },
  { href: "/admin/problems", label: "Problems" },
  { href: "/admin/attendance", label: "Attendance" },
  { href: "/admin/help", label: "Help" },
  { href: "/admin/sync", label: "Sync" },
];

/**
 * Sticky 36px dark admin bar shown above TopBar on every page when logged in.
 * @param {{ openHelpCount?: number }} props
 */
export function AdminBar({ openHelpCount = 0 }) {
  const pathname = usePathname();
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);

  async function handleSyncNow() {
    setSyncing(true);
    try {
      const res = await fetch("/api/sync/all", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Sync failed");
      } else if (!data.started) {
        toast.info("A sync is already running");
      } else {
        toast.success(
          `Synced ${data.totalStudents} students (${data.inserted} new)`
        );
        router.refresh();
      }
    } catch {
      toast.error("Network error while syncing");
    } finally {
      setSyncing(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
    if (pathname?.startsWith("/admin")) {
      router.push("/");
    }
  }

  return (
    <div className="sticky top-0 z-50 h-9 bg-ink text-surface text-[13px] border-b border-ink">
      <div className="max-w-[1200px] mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-4 overflow-x-auto whitespace-nowrap">
        <div className="flex items-center gap-4 shrink-0">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span
              className="w-2 h-2 rounded-full bg-late shrink-0"
              aria-hidden="true"
            />
            Admin mode
          </span>

          <nav aria-label="Admin navigation" className="flex items-center gap-3">
            {ADMIN_LINKS.map((link) => {
              const active = pathname?.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "inline-flex items-center px-1.5 py-0.5 rounded-[6px] transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-surface",
                    active
                      ? "bg-surface/15 text-surface font-medium"
                      : "text-surface/75 hover:text-surface"
                  )}
                >
                  {link.label}
                  {link.href === "/admin/help" && openHelpCount > 0 ? (
                    <span className="ml-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-late px-1 text-[11px] font-semibold text-ink tabular-nums">
                      {openHelpCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/"
            className="px-2 py-0.5 rounded-[6px] text-surface/85 hover:text-surface hover:bg-surface/10 transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-surface"
          >
            Public site
          </Link>
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncNow}
            className="px-2 py-0.5 rounded-[6px] text-surface/90 hover:text-surface hover:bg-surface/10 transition-colors duration-120 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-surface"
          >
            {syncing ? "Syncing..." : "Sync now"}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-2 py-0.5 rounded-[6px] text-surface/75 hover:text-surface hover:bg-surface/10 transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-surface"
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}
