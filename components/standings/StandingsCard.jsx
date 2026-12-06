"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ScopeTabs } from "@/components/standings/ScopeTabs";
import { StandingsTable } from "@/components/standings/StandingsTable";
import { StandingsList } from "@/components/standings/StandingsList";
import { Legend } from "@/components/standings/Legend";
import { SearchInput } from "@/components/data/SearchInput";
import { EmptyState } from "@/components/data/EmptyState";

/**
 * Main bordered scoreboard card containing toolbar, desktop table / mobile list, and legend.
 */
export function StandingsCard({ data, meStudentId, isAdmin }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState(data.rows);

  const { scope, selectedAssignment, problems } = data;

  function handleScopeChange(nextScope) {
    const params = new URLSearchParams();
    if (nextScope !== "assignment") {
      params.set("scope", nextScope);
    }
    if (nextScope === "assignment" && selectedAssignment?._id) {
      params.set("assignmentId", selectedAssignment._id);
    }
    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/");
  }

  async function handleOverride(studentId, problemId, state) {
    const res = await fetch("/api/solves/override", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, problemId, state }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error || "Failed to update solve status");
      return;
    }

    setRows((prev) =>
      prev.map((row) => {
        if (row.studentId !== studentId) return row;
        const nextCell =
          state === "clear"
            ? { status: "unsolved", manual: false, solvedAt: null }
            : state === "solved"
              ? {
                  status: "solved",
                  manual: true,
                  solvedAt: new Date().toISOString(),
                }
              : { status: "unsolved", manual: true, solvedAt: null };

        const nextCells = { ...row.cells, [problemId]: nextCell };
        const solvedCount = Object.values(nextCells).filter(
          (c) => c.status === "solved" || c.status === "late"
        ).length;

        return { ...row, cells: nextCells, solvedCount };
      })
    );

    toast.success("Solve status updated");
    router.refresh();
  }

  const filteredRows = rows.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.name.toLowerCase().includes(q) ||
      r.cfHandle.toLowerCase().includes(q) ||
      r.lcUsername.toLowerCase().includes(q)
    );
  });

  const csvParams = new URLSearchParams({ scope });
  if (scope === "assignment" && selectedAssignment?._id) {
    csvParams.set("assignmentId", selectedAssignment._id);
  }

  return (
    <div className="rounded-[10px] border border-hairline bg-surface overflow-hidden">
      <div className="p-3 md:px-4 md:py-3 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <ScopeTabs value={scope} onChange={handleScopeChange} />
        <SearchInput
          placeholder="Search student or handle..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-60"
        />
      </div>

      {filteredRows.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title="No matching students"
            description="Try a different search query or add students in Admin."
          />
        </div>
      ) : (
        <>
          <StandingsTable
            scope={scope}
            problems={problems}
            rows={filteredRows}
            meStudentId={meStudentId}
            isAdmin={isAdmin}
            onOverride={handleOverride}
          />
          <StandingsList
            scope={scope}
            problems={problems}
            rows={filteredRows}
            meStudentId={meStudentId}
          />
        </>
      )}

      <Legend
        csvHref={`/api/export/standings?${csvParams.toString()}`}
        showCellLegend={scope === "assignment"}
      />
    </div>
  );
}
