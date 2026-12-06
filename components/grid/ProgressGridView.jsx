"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { DataTable } from "@/components/data/DataTable";
import { PlatformTag } from "@/components/data/PlatformTag";
import { SolvedCell } from "@/components/data/SolvedCell";
import { EmptyState } from "@/components/data/EmptyState";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Interactive Progress Grid matrix (students x assignment problems).
 * When `isAdmin` is true, clicking any cell opens an override menu.
 */
export function ProgressGridView({ data, isAdmin }) {
  const router = useRouter();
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
              ? { status: "solved", manual: true, solvedAt: new Date().toISOString() }
              : { status: "unsolved", manual: true, solvedAt: null },
      },
    }));

    toast.success("Solve status updated");
    router.refresh();
  }

  const csvHref = selectedAssignment
    ? `/api/export/grid?assignmentId=${selectedAssignment._id}`
    : "/api/export/grid";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {assignments.length > 0 ? (
            <label className="flex items-center gap-2.5">
              <span className="text-[12px] font-medium text-muted-foreground whitespace-nowrap">
                Assignment
              </span>
              <select
                aria-label="Select assignment"
                value={selectedAssignment?._id || ""}
                onChange={(e) =>
                  router.push(`/progress?assignmentId=${e.target.value}`)
                }
                className="h-8 px-2.5 rounded-md border border-border bg-background text-[14px] text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {assignments.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <a
            href={csvHref}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-background text-[12px] font-medium text-foreground hover:bg-surface-low transition-colors duration-150"
          >
            <Download size={14} strokeWidth={1.5} className="text-muted-foreground" />
            Download CSV
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[12px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Check size={14} strokeWidth={2} className="text-solved" aria-hidden="true" />
            Solved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check size={14} strokeWidth={2} className="text-late" aria-hidden="true" />
            Late
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-muted-foreground" />
            Manual
          </span>
          {isAdmin ? (
            <span className="text-primary font-medium">
              Click any cell to override
            </span>
          ) : null}
        </div>
      </div>

      {students.length === 0 || problems.length === 0 ? (
        <EmptyState
          title="Nothing to display yet"
          description="Add students and problems (or an assignment) in the Admin panel."
        />
      ) : (
        <DataTable>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-surface-low h-11">
                <th
                  scope="col"
                  className="sticky left-0 z-10 bg-surface-low border-r border-border px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap min-w-[170px]"
                >
                  Student
                </th>
                {problems.map((problem) => (
                  <th
                    key={problem._id}
                    scope="col"
                    className="px-3 py-2 text-[12px] font-medium text-muted-foreground whitespace-nowrap min-w-[140px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate max-w-[110px]" title={problem.title}>
                        {problem.title}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <PlatformTag platform={problem.platform} />
                        <a
                          href={problem.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${problem.title}`}
                          className="text-muted-foreground hover:text-primary"
                        >
                          <ExternalLink size={14} strokeWidth={1.5} />
                        </a>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {students.map((student) => (
                <tr
                  key={student._id}
                  className="h-11 hover:bg-surface-low transition-colors duration-150"
                >
                  <td className="sticky left-0 z-10 bg-background border-r border-border px-4 font-medium text-foreground whitespace-nowrap">
                    {student.name}
                  </td>
                  {problems.map((problem) => {
                    const cell = cells[student._id]?.[problem._id] || {
                      status: "unsolved",
                      manual: false,
                    };

                    if (!isAdmin) {
                      return (
                        <td key={problem._id} className="p-0 text-center">
                          <SolvedCell status={cell.status} manual={cell.manual} />
                        </td>
                      );
                    }

                    return (
                      <td key={problem._id} className="p-0 text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              className="w-full h-11 hover:bg-surface-container/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <SolvedCell
                                status={cell.status}
                                manual={cell.manual}
                              />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="center">
                            <DropdownMenuItem
                              onClick={() =>
                                handleOverride(student._id, problem._id, "solved")
                              }
                            >
                              Mark solved
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                handleOverride(student._id, problem._id, "unsolved")
                              }
                            >
                              Mark unsolved
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                handleOverride(student._id, problem._id, "clear")
                              }
                            >
                              Clear override
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </DataTable>
      )}
    </div>
  );
}
