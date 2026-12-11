"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/PageHeader";
import { StudentCell } from "@/components/data/StudentCell";
import { PlatformTag } from "@/components/data/PlatformTag";
import { SearchInput } from "@/components/data/SearchInput";
import { Skeleton } from "@/components/data/Skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

export default function AdminHelpPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [showResolved, setShowResolved] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin-help-requests"],
    queryFn: async () => {
      const res = await fetch("/api/help-requests");
      if (!res.ok) throw new Error("Failed to load help requests");
      return res.json();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, status }) => {
      const res = await fetch(`/api/help-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Action failed");
      return json;
    },
    onSuccess: (_data, vars) => {
      toast.success(vars.status === "resolved" ? "Marked resolved" : "Reopened");
      queryClient.invalidateQueries({ queryKey: ["admin-help-requests"] });
      router.refresh();
    },
    onError: (err) => toast.error(err.message),
  });

  const requests = data?.requests || [];
  const openCount = data?.openCount ?? requests.filter((r) => r.status === "open").length;

  const filtered = requests.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const haystacks = [
      r.student?.name,
      r.student?.cfHandle,
      r.student?.lcUsername,
      r.problem?.title,
      r.problem?.problemId,
    ];
    return haystacks.some((value) => (value || "").toLowerCase().includes(q));
  });

  const visible = filtered.filter(
    (r) => showResolved || r.status === "open"
  );

  return (
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
      <PageHeader
        eyebrow="Admin"
        title="Help requests"
        subtitle={`${openCount} open`}
      />

      <div className="rounded-[10px] border border-hairline bg-surface overflow-hidden">
        <div className="p-3 md:px-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
          <SearchInput
            placeholder="Search student or problem..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64"
          />

          <label className="inline-flex items-center gap-2 text-[13px] text-muted-text cursor-pointer">
            <Checkbox
              checked={showResolved}
              onCheckedChange={(v) => setShowResolved(Boolean(v))}
            />
            Show resolved
          </label>
        </div>

        {error ? (
          <div className="p-4">
            <ErrorState message={error.message} onRetry={refetch} />
          </div>
        ) : isLoading ? (
          <Skeleton rows={4} />
        ) : visible.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title={
                search.trim()
                  ? "No matching help requests"
                  : showResolved
                    ? "No help requests"
                    : "No open help requests"
              }
              description="Students tap “Need help” on a problem in Problems; their requests will show up here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="h-[46px] border-b border-hairline bg-paper">
                  <th className="px-3 w-12 text-right text-[12px] font-medium text-muted-text whitespace-nowrap">
                    #
                  </th>
                  <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                    Student
                  </th>
                  <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                    Problem
                  </th>
                  <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                    Assignment
                  </th>
                  <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                    Requested
                  </th>
                  <th className="px-4 text-right text-[12px] font-medium text-muted-text whitespace-nowrap">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {visible.map((r, idx) => {
                  const isPending =
                    updateMutation.isPending && updateMutation.variables?.id === r._id;
                  return (
                    <tr
                      key={r._id}
                      className="h-[52px] hover:bg-paper/60 transition-colors duration-120"
                    >
                      <td className="px-3 text-right font-mono text-[12px] text-muted-text tabular-nums whitespace-nowrap">
                        {idx + 1}
                      </td>
                      <td className="px-4 whitespace-nowrap">
                        {r.student ? (
                          <div className="flex items-center gap-2">
                            <StudentCell
                              name={r.student.name}
                              cfHandle={r.student.cfHandle}
                              lcUsername={r.student.lcUsername}
                            />
                            {!r.student.active ? (
                              <span className="text-[11px] text-muted-text">
                                (Archived)
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-[13px] text-muted-text">
                            Unknown student
                          </span>
                        )}
                      </td>
                      <td className="px-4 whitespace-nowrap">
                        {r.problem ? (
                          <span className="inline-flex items-center gap-2">
                            <a
                              href={r.problem.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[13px] font-medium text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink rounded-[4px]"
                            >
                              {r.problem.title}
                              <ExternalLink size={12} strokeWidth={1.75} aria-hidden="true" />
                            </a>
                            <PlatformTag platform={r.problem.platform} />
                            {r.alreadySolved ? (
                              <span className="rounded-[4px] bg-solved px-1.5 py-0.5 text-[11px] font-medium text-surface">
                                Solved
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          <span className="text-[13px] text-muted-text">
                            Unknown problem
                          </span>
                        )}
                      </td>
                      <td className="px-4 text-[13px] text-muted-text whitespace-nowrap">
                        {r.assignmentTitles?.length
                          ? r.assignmentTitles.join(", ")
                          : "—"}
                      </td>
                      <td className="px-4 text-[13px] text-muted-text tabular-nums whitespace-nowrap">
                        {r.requestedAt
                          ? format(new Date(r.requestedAt), "MMM d, yyyy h:mm a")
                          : "—"}
                      </td>
                      <td className="px-4 text-right whitespace-nowrap">
                        {r.status === "open" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isPending}
                            onClick={() =>
                              updateMutation.mutate({ id: r._id, status: "resolved" })
                            }
                          >
                            {isPending ? "Saving..." : "Mark resolved"}
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isPending}
                            onClick={() =>
                              updateMutation.mutate({ id: r._id, status: "open" })
                            }
                          >
                            {isPending ? "Saving..." : "Reopen"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
