"use client";

import { usePathname } from "next/navigation";
import { NavTabs } from "@/components/shell/NavTabs";
import { IdentityPicker } from "@/components/shell/IdentityPicker";
import { cn } from "@/lib/utils";

/**
 * Sticky public top bar: NavTabs (desktop) + IdentityPicker.
 * Hidden on `/admin/*` pages so admin pages only have the AdminBar.
 */
export function TopBar({
  students,
  selectedStudentId,
  isAdmin = false,
}) {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <header
      className={cn(
        "sticky z-40 bg-surface border-b border-hairline h-12 md:h-14",
        isAdmin ? "top-9" : "top-0"
      )}
    >
      <div className="max-w-[1200px] mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center h-full min-w-0">
          <NavTabs />
        </div>

        <div className="shrink-0 ml-auto">
          <IdentityPicker
            students={students}
            selectedStudentId={selectedStudentId}
            compact
          />
        </div>
      </div>
    </header>
  );
}
