import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * 36px-high search input matching the warm-paper & hairline design system.
 */
export function SearchInput({ className, ...props }) {
  return (
    <div className={cn("relative flex items-center", className)}>
      <Search
        size={14}
        strokeWidth={1.75}
        className="text-muted-text absolute left-3 pointer-events-none"
        aria-hidden="true"
      />
      <input
        type="search"
        className="w-full h-9 pl-8 pr-3 rounded-[6px] border border-hairline bg-surface text-[13px] text-ink placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-ink"
        {...props}
      />
    </div>
  );
}
