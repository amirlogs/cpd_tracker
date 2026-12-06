"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNowStrict } from "date-fns";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/PageHeader";
import { StudentCell } from "@/components/data/StudentCell";
import { StatusDot } from "@/components/data/StatusDot";
import { Skeleton } from "@/components/data/Skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Button } from "@/components/ui/button";

function getSyncStatus(student) {
  if (student.syncError) return "failed";
  if (student.lastSyncAt) return "ok";
  return "never";
}

export default function AdminSyncPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin-sync-students"],
    queryFn: async () => {
      const res = await fetch("/api/students");
      if (!res.ok) throw new Error("Failed to load students");
      return res.json();
    },
  });

  const syncAllMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/sync/all", { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Sync all failed");
      return json;
    },
    onSuccess: (res) => {
      if (!res.started) {
        toast.info("A sync is already running");
      } else {
        toast.success(
          `Synced ${res.totalStudents} students (${res.inserted} new solves, ${res.failures} failures)`
        );
      }
      queryClient.invalidateQueries({ queryKey: ["admin-sync-students"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const syncOneMutation = useMutation({
    mutationFn: async (id) => {
      const res = await fetch(`/api/sync/student/${id}`, { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Sync failed");
      return json;
    },
    onSuccess: (res) => {
      if (res.error) {
        toast.error(`Sync error: ${res.error}`);
      } else {
        toast.success(`Synced (${res.inserted} new solves)`);
      }
      queryClient.invalidateQueries({ queryKey: ["admin-sync-students"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const students = data?.students || [];

  return (
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
      <PageHeader
        eyebrow="Admin"
        title="Sync"
        subtitle="Codeforces and LeetCode submissions sync sequentially to respect API rate limits."
        actions={
          <Button
            disabled={syncAllMutation.isPending}
            onClick={() => syncAllMutation.mutate()}
          >
            {syncAllMutation.isPending ? "Syncing all..." : "Sync all"}
          </Button>
        }
      />

      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : isLoading ? (
        <Skeleton rows={6} />
      ) : students.length === 0 ? (
        <EmptyState
          title="No active students"
          description="Add students in the Students tab to sync their submissions."
        />
      ) : (
        <div className="rounded-[10px] border border-hairline bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="h-[46px] border-b border-hairline bg-paper">
                  <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                    Student
                  </th>
                  <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                    Status
                  </th>
                  <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                    Last synced
                  </th>
                  <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                    Error
                  </th>
                  <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {students.map((s) => (
                  <tr key={s._id} className="h-[52px] hover:bg-paper/60">
                    <td className="px-4 whitespace-nowrap">
                      <StudentCell
                        name={s.name}
                        cfHandle={s.cfHandle}
                        lcUsername={s.lcUsername}
                      />
                    </td>
                    <td className="px-4 whitespace-nowrap">
                      <StatusDot status={getSyncStatus(s)} />
                    </td>
                    <td className="px-4 text-[12px] text-muted-text tabular-nums whitespace-nowrap">
                      {s.lastSyncAt
                        ? formatDistanceToNowStrict(new Date(s.lastSyncAt), {
                            addSuffix: true,
                          })
                        : "Never"}
                    </td>
                    <td className="px-4 text-[12px] text-danger max-w-xs truncate">
                      {s.syncError || "—"}
                    </td>
                    <td className="px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={syncOneMutation.isPending}
                        onClick={() => syncOneMutation.mutate(s._id)}
                        className="text-[12px] font-medium text-ink hover:underline disabled:opacity-50"
                      >
                        Sync now
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
