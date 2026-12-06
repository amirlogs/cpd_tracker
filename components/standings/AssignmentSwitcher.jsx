"use client";

import { useRouter } from "next/navigation";

/**
 * Compact assignment switcher in the Standings PageHeader.
 */
export function AssignmentSwitcher({ assignments, selectedId, scope }) {
  const router = useRouter();

  if (!assignments || assignments.length <= 1) {
    return null;
  }

  return (
    <select
      aria-label="Switch assignment"
      value={selectedId || ""}
      onChange={(e) => {
        const params = new URLSearchParams();
        if (scope && scope !== "assignment") {
          params.set("scope", scope);
        }
        if (e.target.value) {
          params.set("assignmentId", e.target.value);
        }
        router.push(`/?${params.toString()}`);
      }}
      className="h-[34px] px-2.5 rounded-[8px] border border-hairline bg-surface text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-ink"
    >
      {assignments.map((a) => (
        <option key={a._id} value={a._id}>
          {a.title}
        </option>
      ))}
    </select>
  );
}
