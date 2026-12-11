"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Download, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/PageHeader";
import { PlatformTag } from "@/components/data/PlatformTag";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminProblemsPage() {
  const queryClient = useQueryClient();
  const [bulkText, setBulkText] = useState("");
  const [problemFilter, setProblemFilter] = useState("");
  const [preview, setPreview] = useState(null);

  const problemsQuery = useQuery({
    queryKey: ["admin-problems"],
    queryFn: async () => {
      const res = await fetch("/api/problems");
      if (!res.ok) throw new Error("Failed to load problems");
      return res.json();
    },
  });

  const bulkMutation = useMutation({
    mutationFn: async ({ mode }) => {
      const res = await fetch("/api/problems/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: bulkText, mode }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Bulk action failed");
      return { mode, ...json };
    },
    onSuccess: (res) => {
      if (res.mode === "preview") {
        setPreview(res);
      } else {
        toast.success(`Saved ${res.createdCount} new problems`);
        setBulkText("");
        setPreview(null);
        queryClient.invalidateQueries({ queryKey: ["admin-problems"] });
      }
    },
    onError: (err) => toast.error(err.message),
  });

  const refreshInfoMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/problems/refresh-info", { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to refresh problem info");
      return json;
    },
    onSuccess: (res) => {
      toast.success(
        `Refreshed ${res.updated} of ${res.total} problems (${res.failed} could not be fetched)`
      );
      queryClient.invalidateQueries({ queryKey: ["admin-problems"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const problems = useMemo(
    () => problemsQuery.data?.problems || [],
    [problemsQuery.data]
  );
  const filteredProblems = useMemo(() => {
    const q = problemFilter.trim().toLowerCase();
    if (!q) return problems;
    return problems.filter(
      (p) =>
        p.title?.toLowerCase().includes(q) ||
        p.problemId?.toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q))
    );
  }, [problems, problemFilter]);

  return (
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
      <PageHeader
        eyebrow="Admin"
        title="Problems"
        actions={
          <>
            <a
              href="/api/export/grid"
              className="h-[34px] px-3 rounded-[8px] border border-hairline bg-surface text-[13px] font-medium text-ink inline-flex items-center gap-1.5 hover:bg-paper transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              <Download size={14} strokeWidth={1.75} aria-hidden="true" />
              Export Progress CSV
            </a>
            <Button
              type="button"
              variant="outline"
              disabled={refreshInfoMutation.isPending}
              onClick={() => refreshInfoMutation.mutate()}
            >
              <RefreshCw
                size={14}
                strokeWidth={1.75}
                aria-hidden="true"
                className={refreshInfoMutation.isPending ? "animate-spin" : ""}
              />
              {refreshInfoMutation.isPending ? "Refreshing..." : "Refresh titles"}
            </Button>
          </>
        }
      />

      <section className="rounded-[10px] border border-hairline bg-surface p-5 flex flex-col gap-4">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[16px] font-medium text-ink">
            Bulk add problems
          </h2>
          <p className="text-[12px] text-muted-text">
            Paste Codeforces or LeetCode URLs (one per line). Preview before
            saving.
          </p>
        </div>

        <textarea
          rows={5}
          value={bulkText}
          onChange={(e) => {
            setBulkText(e.target.value);
            setPreview(null);
          }}
          placeholder={
            "https://codeforces.com/contest/1800/problem/A\nhttps://leetcode.com/problems/two-sum/"
          }
          className="w-full rounded-[6px] border border-hairline bg-paper px-3 py-2 font-mono text-[12px] text-ink placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-ink"
        />

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={!bulkText.trim() || bulkMutation.isPending}
            onClick={() => bulkMutation.mutate({ mode: "preview" })}
          >
            Preview
          </Button>
          {preview && preview.items.length > 0 ? (
            <Button
              type="button"
              disabled={bulkMutation.isPending}
              onClick={() => bulkMutation.mutate({ mode: "save" })}
            >
              Save {preview.items.filter((i) => !i.alreadyExists).length} new
              problems
            </Button>
          ) : null}
        </div>

        {preview ? (
          <div className="flex flex-col gap-3 pt-1">
            {preview.errors.length > 0 ? (
              <div className="border border-danger/30 rounded-[8px] bg-paper p-3 flex flex-col gap-1">
                <p className="text-[12px] font-medium text-danger">
                  Errors ({preview.errors.length})
                </p>
                {preview.errors.map((err) => (
                  <p key={err.line} className="text-[12px] text-danger font-mono">
                    Line {err.line}: {err.error} ({err.input})
                  </p>
                ))}
              </div>
            ) : null}

            {preview.items.length > 0 ? (
              <div className="rounded-[10px] border border-hairline overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="h-[46px] border-b border-hairline bg-paper">
                      <th className="px-4 text-[12px] font-medium text-muted-text">
                        Platform
                      </th>
                      <th className="px-4 text-[12px] font-medium text-muted-text">
                        ID
                      </th>
                      <th className="px-4 text-[12px] font-medium text-muted-text">
                        Title
                      </th>
                      <th className="px-4 text-[12px] font-medium text-muted-text">
                        Level
                      </th>
                      <th className="px-4 text-[12px] font-medium text-muted-text text-right">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {preview.items.map((item) => (
                      <tr
                        key={`${item.platform}:${item.problemId}`}
                        className="h-[48px]"
                      >
                        <td className="px-4">
                          <PlatformTag platform={item.platform} />
                        </td>
                        <td className="px-4 font-mono text-[12px] text-muted-text">
                          {item.problemId}
                        </td>
                        <td className="px-4 text-ink">{item.title}</td>
                        <td className="px-4 text-[12px] text-muted-text">
                          {item.rating != null
                            ? item.rating
                            : item.difficulty || "—"}
                          {item.tags?.length ? (
                            <span className="block text-[11px]">
                              {item.tags.join(", ")}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 text-right text-[12px] text-muted-text">
                          {item.alreadyExists ? "Already exists" : "New"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[16px] font-medium text-ink">
              All problems ({problems.length})
            </h2>
            <p className="text-[12px] text-muted-text">
              Every saved question, newest first. Problems appear here as soon
              as they are saved above.
            </p>
          </div>
          {problems.length > 0 ? (
            <Input
              value={problemFilter}
              onChange={(e) => setProblemFilter(e.target.value)}
              placeholder="Filter by title, ID, or tag…"
              className="h-9 w-56 rounded-[6px] border-hairline"
              aria-label="Filter problems"
            />
          ) : null}
        </div>

        {problemsQuery.isLoading ? (
          <p className="text-[13px] text-muted-text">Loading problems…</p>
        ) : problemsQuery.error ? (
          <ErrorState message={problemsQuery.error.message} />
        ) : problems.length === 0 ? (
          <EmptyState
            title="No problems yet"
            description="Paste problem URLs above to add the first ones — they will appear here."
          />
        ) : (
          <div className="rounded-[10px] border border-hairline bg-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="h-[46px] border-b border-hairline bg-paper">
                    <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                      Platform
                    </th>
                    <th className="px-4 text-[12px] font-medium text-muted-text">
                      Title
                    </th>
                    <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                      ID
                    </th>
                    <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                      Level
                    </th>
                    <th className="px-4 text-[12px] font-medium text-muted-text">
                      Tags
                    </th>
                    <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                      Added
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {filteredProblems.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-6 text-center text-[13px] text-muted-text"
                      >
                        No problems match your search.
                      </td>
                    </tr>
                  ) : (
                    filteredProblems.map((p) => (
                      <tr key={p._id} className="h-[52px] hover:bg-paper/60">
                        <td className="px-4 whitespace-nowrap">
                          <PlatformTag platform={p.platform} />
                        </td>
                        <td className="px-4 font-medium text-ink">
                          <a
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink rounded-[4px]"
                          >
                            {p.title}
                          </a>
                        </td>
                        <td className="px-4 font-mono text-[12px] text-muted-text whitespace-nowrap">
                          {p.problemId}
                        </td>
                        <td className="px-4 text-[12px] text-muted-text whitespace-nowrap">
                          {p.rating != null ? p.rating : p.difficulty || "—"}
                        </td>
                        <td className="px-4 text-[12px] text-muted-text">
                          {p.tags?.length ? p.tags.join(", ") : "—"}
                        </td>
                        <td className="px-4 text-[12px] text-muted-text tabular-nums whitespace-nowrap">
                          {p.createdAt
                            ? format(new Date(p.createdAt), "MMM d, yyyy")
                            : "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
