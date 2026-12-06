"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { StudentCell } from "@/components/data/StudentCell";
import { SearchInput } from "@/components/data/SearchInput";
import { PlatformTag } from "@/components/data/PlatformTag";
import { EmptyState } from "@/components/data/EmptyState";
import { StatusCell } from "@/components/standings/StatusCell";
import { Legend } from "@/components/standings/Legend";
import { CellMenu } from "@/components/admin/CellMenu";
import { cn } from "@/lib/utils";

/**
 * Students x Problems matrix table with sticky Student column,
 * full problem titles in headers, search, and admin click-to-override.
 */
export function ProgressMatrix({ data, meStudentId, isAdmin }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [cells, setCells] = useState(data.cells);

  const { assignments, selectedAssignment, students, problems } = data;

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

    setCells((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [problemId]:
          state === "clear"
            ? { status: "unsolved", manual: false, solvedAt: null }
            : state === "solved"
              ? {
                  status: "solved",
                  manual: true,
                  solvedAt: new Date().toISOString(),
                }
              : { status: "unsolved", manual: true, solvedAt: null },
      },
    }));

    toast.success("Solve status updated");
    router.refresh();
  }

  const filteredStudents = students.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      (s.cfHandle || "").toLowerCase().includes(q) ||
      (s.lcUsername || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="rounded-[10px] border border-hairline bg-surface overflow-hidden">
      <div className="p-3 md:px-4 md:py-3 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {assignments.length > 0 ? (
            <label className="flex items-center gap-2">
              <span className="text-[12px] font-medium text-muted-text whitespace-nowrap">
                Assignment
              </span>
              <select
                aria-label="Select assignment"
                value={selectedAssignment?._id || ""}
                onChange={(e) =>
                  router.push(`/progress?assignmentId=${e.target.value}`)
                }
                className="h-9 px-2.5 rounded-[8px] border border-hairline bg-surface text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-ink"
              >
                {assignments.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {problems.length > 0 ? (
            <span className="text-[12px] text-muted-text tabular-nums">
              {problems.length} {problems.length === 1 ? "problem" : "problems"}
            </span>
          ) : null}
        </div>

        <SearchInput
          placeholder="Search student or handle..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-60"
        />
      </div>

      {filteredStudents.length === 0 || problems.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title="Nothing to display"
            description="Add students and problems in Admin, or try another search."
          />
        </div>
      ) : (
        <div className="overflow-auto max-h-[72vh]">
          <table className="w-max min-w-full text-left border-collapse">
            <thead>
              <tr className="h-[46px] border-b border-hairline bg-paper">
                <th
                  scope="col"
                  className="sticky left-0 top-0 z-20 bg-paper px-3 w-12 text-right text-[12px] font-medium text-muted-text whitespace-nowrap"
                >
                  #
                </th>
                <th
                  scope="col"
                  className="sticky left-12 top-0 z-20 bg-paper border-r border-hairline px-4 text-[12px] font-medium text-muted-text whitespace-nowrap min-w-[200px]"
                >
                  Student
                </th>
                {problems.map((problem) => (
                  <th
                    key={problem._id}
                    scope="col"
                    className="sticky top-0 z-10 bg-paper px-3 py-2 text-[12px] font-medium text-ink whitespace-nowrap min-w-[140px]"
                  >
                    <a
                      href={problem.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={problem.title}
                      className="inline-flex items-center justify-center gap-1.5 w-full rounded-[6px] px-1.5 py-1 hover:bg-tint transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                    >
                      <span className="truncate max-w-[115px] hover:underline">
                        {problem.title}
                      </span>
                      <PlatformTag platform={problem.platform} />
                      <ExternalLink
                        size={12}
                        strokeWidth={1.75}
                        className="text-muted-text shrink-0"
                        aria-hidden="true"
                      />
                    </a>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredStudents.map((student, idx) => {
                const isYou = student._id === meStudentId;
                const stickyBg = isYou ? "bg-you-highlight" : "bg-surface";

                return (
                  <tr
                    key={student._id}
                    className={cn(
                      "h-[52px] transition-colors duration-120",
                      isYou ? "bg-you-highlight" : "hover:bg-paper/60"
                    )}
                  >
                    <td
                      className={cn(
                        "sticky left-0 z-10 px-3 w-12 text-right font-mono text-[12px] text-muted-text tabular-nums whitespace-nowrap",
                        stickyBg
                      )}
                    >
                      {idx + 1}
                    </td>
                    <td
                      className={cn(
                        "sticky left-12 z-10 border-r border-hairline px-4 whitespace-nowrap",
                        stickyBg
                      )}
                    >
                      <StudentCell
                        name={student.name}
                        cfHandle={student.cfHandle}
                        lcUsername={student.lcUsername}
                      />
                    </td>
                    {problems.map((problem) => {
                      const cell = cells[student._id]?.[problem._id] || {
                        status: "unsolved",
                        manual: false,
                      };
                      return (
                        <td key={problem._id} className="px-3 text-center">
                          {isAdmin ? (
                            <CellMenu
                              studentId={student._id}
                              problemId={problem._id}
                              cell={cell}
                              onOverride={handleOverride}
                            />
                          ) : (
                            <StatusCell
                              status={cell.status}
                              manual={cell.manual}
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Legend showCellLegend />
    </div>
  );
}
