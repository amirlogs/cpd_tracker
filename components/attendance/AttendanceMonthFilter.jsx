"use client";

import { useRouter } from "next/navigation";
import { format } from "date-fns";

/**
 * Formats "2026-12" into "December 2026".
 * @param {string} ym
 */
function formatMonthLabel(ym) {
  const [y, m] = ym.split("-").map(Number);
  return format(new Date(Date.UTC(y, m - 1, 1)), "MMMM yyyy");
}

/**
 * Month filter dropdown for the public Attendance page.
 */
export function AttendanceMonthFilter({ months, selectedMonth }) {
  const router = useRouter();

  if (!months || months.length === 0) {
    return null;
  }

  return (
    <label className="inline-flex items-center gap-2">
      <span className="text-[12px] font-medium text-muted-text">Month</span>
      <select
        aria-label="Filter attendance by month"
        value={selectedMonth}
        onChange={(e) => {
          const val = e.target.value;
          router.push(val === "all" ? "/attendance?month=all" : `/attendance?month=${val}`);
        }}
        className="h-[34px] px-2.5 rounded-[8px] border border-hairline bg-surface text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-ink"
      >
        {months.map((ym) => (
          <option key={ym} value={ym}>
            {formatMonthLabel(ym)}
          </option>
        ))}
        <option value="all">All months</option>
      </select>
    </label>
  );
}
