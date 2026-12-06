"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { StatusDot } from "@/components/data/StatusDot";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function getSyncStatus(student) {
  if (student.syncError) return "failed";
  if (student.lastSyncAt) return "ok";
  return "never";
}

export default function AdminStudentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", cfHandle: "", lcUsername: "" });
  const [formError, setFormError] = useState("");

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin-students", showArchived],
    queryFn: async () => {
      const res = await fetch(
        `/api/students?includeArchived=${showArchived ? "true" : "false"}`
      );
      if (!res.ok) throw new Error("Failed to load students");
      return res.json();
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      const url = editing
        ? `/api/students/${editing._id}`
        : "/api/students";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to save student");
      return json;
    },
    onSuccess: () => {
      toast.success(editing ? "Student updated" : "Student added");
      setDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admin-students"] });
    },
    onError: (err) => {
      setFormError(err.message);
    },
  });

  const archiveMutation = useMutation({
    mutationFn: async ({ id, restore }) => {
      const res = await fetch(`/api/students/${id}`, {
        method: restore ? "PATCH" : "DELETE",
        headers: restore ? { "Content-Type": "application/json" } : undefined,
        body: restore ? JSON.stringify({ active: true }) : undefined,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Action failed");
      return json;
    },
    onSuccess: (_data, vars) => {
      toast.success(vars.restore ? "Student restored" : "Student archived");
      queryClient.invalidateQueries({ queryKey: ["admin-students"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const syncMutation = useMutation({
    mutationFn: async (id) => {
      const res = await fetch(`/api/sync/student/${id}`, { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Sync failed");
      return json;
    },
    onSuccess: (res) => {
      if (res.error) {
        toast.error(`Sync finished with error: ${res.error}`);
      } else {
        toast.success(`Synced (${res.inserted} new solves)`);
      }
      queryClient.invalidateQueries({ queryKey: ["admin-students"] });
    },
    onError: (err) => toast.error(err.message),
  });

  function openCreate() {
    setEditing(null);
    setForm({ name: "", cfHandle: "", lcUsername: "" });
    setFormError("");
    setDialogOpen(true);
  }

  function openEdit(student) {
    setEditing(student);
    setForm({
      name: student.name || "",
      cfHandle: student.cfHandle || "",
      lcUsername: student.lcUsername || "",
    });
    setFormError("");
    setDialogOpen(true);
  }

  function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    saveMutation.mutate(form);
  }

  const students = (data?.students || []).filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      (s.cfHandle || "").toLowerCase().includes(q) ||
      (s.lcUsername || "").toLowerCase().includes(q)
    );
  });

  return (
    <main
      className="flex-1 w-full mx-auto px-4 md:px-8 py-6 md:py-8 flex flex-col gap-5"
      style={{ maxWidth: "1100px" }}
    >
      <PageHeader
        title="Students"
        actions={
          <>
            <label className="inline-flex items-center gap-2 text-[12px] text-muted-foreground cursor-pointer">
              <Checkbox
                checked={showArchived}
                onCheckedChange={(v) => setShowArchived(Boolean(v))}
              />
              Show archived
            </label>
            <div className="relative flex items-center">
              <Search
                size={14}
                className="text-muted-foreground absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <Input
                type="search"
                placeholder="Search students..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-52 pl-8"
              />
            </div>
            <Button onClick={openCreate}>Add student</Button>
          </>
        }
      />

      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : isLoading ? (
        <div className="border border-border rounded-lg p-6 text-[14px] text-muted-foreground">
          Loading students...
        </div>
      ) : students.length === 0 ? (
        <EmptyState
          title="No students found"
          description="Add a student to start syncing Codeforces and LeetCode submissions."
        />
      ) : (
        <DataTable>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-surface-low h-11">
                <th className="sticky left-0 z-10 bg-surface-low px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap">
                  Name
                </th>
                <th className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap">
                  Codeforces handle
                </th>
                <th className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap">
                  LeetCode username
                </th>
                <th className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap">
                  Sync status
                </th>
                <th className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {students.map((s) => (
                <tr
                  key={s._id}
                  className="h-11 hover:bg-surface-low transition-colors duration-150"
                >
                  <td className="sticky left-0 z-10 bg-background px-4 font-medium text-foreground whitespace-nowrap">
                    {s.name}
                    {!s.active ? (
                      <span className="ml-2 text-[12px] text-muted-foreground">
                        (Archived)
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 font-mono text-[12px] text-muted-foreground whitespace-nowrap">
                    {s.cfHandle || "—"}
                  </td>
                  <td className="px-4 font-mono text-[12px] text-muted-foreground whitespace-nowrap">
                    {s.lcUsername || "—"}
                  </td>
                  <td className="px-4 whitespace-nowrap">
                    <StatusDot
                      status={getSyncStatus(s)}
                      title={s.syncError || undefined}
                    />
                  </td>
                  <td className="px-4 whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-3 text-[12px] font-medium">
                      <button
                        type="button"
                        disabled={syncMutation.isPending}
                        onClick={() => syncMutation.mutate(s._id)}
                        className="text-primary hover:underline disabled:opacity-50"
                      >
                        Sync now
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        Edit
                      </button>
                      {s.active ? (
                        <button
                          type="button"
                          onClick={() =>
                            archiveMutation.mutate({ id: s._id, restore: false })
                          }
                          className="text-muted-foreground hover:text-danger"
                        >
                          Archive
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            archiveMutation.mutate({ id: s._id, restore: true })
                          }
                          className="text-primary hover:underline"
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataTable>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit student" : "Add student"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-foreground">
                Name
              </span>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Aarav Mehta"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-foreground">
                Codeforces handle
              </span>
              <Input
                value={form.cfHandle}
                onChange={(e) => setForm({ ...form, cfHandle: e.target.value })}
                placeholder="e.g. tourist"
                className="font-mono"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-foreground">
                LeetCode username
              </span>
              <Input
                value={form.lcUsername}
                onChange={(e) =>
                  setForm({ ...form, lcUsername: e.target.value })
                }
                placeholder="e.g. neal_wu"
                className="font-mono"
              />
            </label>

            {formError ? (
              <p role="alert" className="text-[12px] text-danger">
                {formError}
              </p>
            ) : null}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending
                  ? "Validating & saving..."
                  : editing
                    ? "Save changes"
                    : "Add student"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
