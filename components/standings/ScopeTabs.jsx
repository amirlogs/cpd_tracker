"use client";

import { cn } from "@/lib/utils";

const SCOPES = [
  { key: "assignment", label: "This assignment" },
  { key: "week", label: "This week" },
  { key: "all", label: "All time" },
];

/**
 * Segmented control for Standings scopes.
 * @param {{ value: "assignment" | "week" | "all", onChange: (scope: string) => void }} props
 */
export function ScopeTabs({ value, onChange }) {
  return (
    <div
      role="group"
      aria-label="Standings scope"
      className="inline-flex items-center rounded-[8px] border border-hairline bg-paper p-0.5"
    >
      {SCOPES.map((s) => {
        const active = value === s.key;
        return (
          <button
            key={s.key}
            type="button"
            onClick={() => onChange(s.key)}
            className={cn(
              "h-8 px-3 rounded-[6px] text-[13px] transition-colors duration-120 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink",
              active
                ? "bg-surface text-ink font-medium border border-hairline"
                : "text-muted-text hover:text-ink border border-transparent"
            )}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}
