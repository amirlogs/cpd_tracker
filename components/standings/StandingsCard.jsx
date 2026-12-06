"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ScopeTabs } from "@/components/standings/ScopeTabs";
import { StandingsTable } from "@/components/standings/StandingsTable";
import { StandingsList } from "@/components/standings/StandingsList";
import { SearchInput } from "@/components/data/SearchInput";
import { EmptyState } from "@/components/data/EmptyState";

/**
 * Main bordered scoreboard card containing scope tabs, search, and ranked standings.
 */
export function StandingsCard({ data, meStudentId }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const { scope, rows } = data;

  function handleScopeChange(nextScope) {
    router.push(nextScope === "week" ? "/?scope=week" : "/");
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
            problems={[]}
            rows={filteredRows}
            meStudentId={meStudentId}
            isAdmin={false}
          />
          <StandingsList
            scope={scope}
            problems={[]}
            rows={filteredRows}
            meStudentId={meStudentId}
          />
        </>
      )}
    </div>
  );
}
