import Link from "next/link";
import { NavTabs } from "@/components/shell/NavTabs";
import { IdentityPicker } from "@/components/shell/IdentityPicker";
import { cn } from "@/lib/utils";

/**
 * Sticky public top bar: Logo + NavTabs (desktop) + IdentityPicker.
 * Sticks at `top-9` (36px) when AdminBar is present, otherwise `top-0`.
 */
export function TopBar({
  bootcampName,
  students,
  selectedStudentId,
  isAdmin = false,
}) {
  return (
    <header
      className={cn(
        "sticky z-40 bg-surface border-b border-hairline h-12 md:h-14",
        isAdmin ? "top-9" : "top-0"
      )}
    >
      <div className="max-w-[1200px] mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center h-full min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink rounded-[6px]"
          >
            <span
              className="w-4 h-4 rounded-[4px] bg-brand shrink-0"
              aria-hidden="true"
            />
            <span className="text-[14px] md:text-[15px] font-medium text-ink tracking-tight truncate">
              {bootcampName}
            </span>
          </Link>

          <NavTabs />
        </div>

        <div className="shrink-0">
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
