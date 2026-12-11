"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/PageHeader";
import { StudentCell } from "@/components/data/StudentCell";
import { SearchInput } from "@/components/data/SearchInput";
import { StatusDot } from "@/components/data/StatusDot";
import { Skeleton } from "@/components/data/Skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
  const [checkHandles, setCheckHandles] = useState(true);

  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [bulkCheck, setBulkCheck] = useState(true);
  const [bulkPreview, setBulkPreview] = useState(null);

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

  const bulkMutation = useMutation({
    mutationFn: async (mode) => {
      const res = await fetch("/api/students/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: bulkText,
          mode,
          checkHandles: bulkCheck,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Bulk action failed");
      return json;
    },
    onSuccess: (data, mode) => {
      if (mode === "preview") {
        setBulkPreview(data);
        return;
      }
      toast.success(
        `Imported ${data.createdCount} student${data.createdCount === 1 ? "" : "s"}${
          data.skippedCount > 0 ? ` (${data.skippedCount} skipped)` : ""
        }`
      );
      setBulkOpen(false);
      setBulkText("");
      setBulkPreview(null);
      queryClient.invalidateQueries({ queryKey: ["admin-students"] });
      if (data.createdCount > 0) {
        fetch("/api/sync/all", { method: "POST" }).catch(() => {});
      }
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
    setCheckHandles(true);
    setFormError("");
    setDialogOpen(true);
  }

  function openBulk() {
    setBulkText("");
    setBulkCheck(true);
    setBulkPreview(null);
    setBulkOpen(true);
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
    saveMutation.mutate(editing ? form : { ...form, checkHandles });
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
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
      <PageHeader
        eyebrow="Admin"
        title="Students"
        actions={
          <>
            <a
              href="/api/export/standings"
              className="h-[34px] px-3 rounded-[8px] border border-hairline bg-surface text-[13px] font-medium text-ink inline-flex items-center gap-1.5 hover:bg-paper transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              <Download size={14} strokeWidth={1.75} aria-hidden="true" />
              Export Standings CSV
            </a>
            <Button variant="outline" onClick={openBulk}>
              Add many
            </Button>
            <Button onClick={openCreate}>Add student</Button>
          </>
        }
      />

      <div className="rounded-[10px] border border-hairline bg-surface overflow-hidden">
        <div className="p-3 md:px-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
          <SearchInput
            placeholder="Search students or handles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64"
          />

          <label className="inline-flex items-center gap-2 text-[13px] text-muted-text cursor-pointer">
            <Checkbox
              checked={showArchived}
              onCheckedChange={(v) => setShowArchived(Boolean(v))}
            />
            Show archived
          </label>
        </div>

        {error ? (
          <div className="p-4">
            <ErrorState message={error.message} onRetry={refetch} />
          </div>
        ) : isLoading ? (
          <Skeleton rows={6} />
        ) : students.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No students found"
              description="Add a student to start syncing Codeforces and LeetCode submissions."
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
                    Codeforces handle
                  </th>
                  <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                    LeetCode username
                  </th>
                  <th className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap">
                    Sync status
                  </th>
                  <th className="px-4 w-16 text-right text-[12px] font-medium text-muted-foreground whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {students.map((s, idx) => (
                  <tr
                    key={s._id}
                    className="h-[52px] hover:bg-paper/60 transition-colors duration-120"
                  >
                    <td className="px-3 w-12 text-right font-mono text-[12px] text-muted-text tabular-nums whitespace-nowrap">
                      {idx + 1}
                    </td>
                    <td className="px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <StudentCell name={s.name} />
                        {!s.active ? (
                          <span className="text-[11px] text-muted-text">
                            (Archived)
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 font-mono text-[12px] text-muted-text whitespace-nowrap">
                      {s.cfHandle || "—"}
                    </td>
                    <td className="px-4 font-mono text-[12px] text-muted-text whitespace-nowrap">
                      {s.lcUsername || "—"}
                    </td>
                    <td className="px-4 whitespace-nowrap">
                      <StatusDot
                        status={getSyncStatus(s)}
                        title={s.syncError || undefined}
                      />
                    </td>
                    <td className="px-4 text-right whitespace-nowrap">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Actions for ${s.name}`}
                            >
                              <MoreHorizontal size={16} />
                            </Button>
                          }
                        />
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEdit(s)}>
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={syncMutation.isPending}
                            onClick={() => syncMutation.mutate(s._id)}
                          >
                            Sync now
                          </DropdownMenuItem>
                          {s.active ? (
                            <DropdownMenuItem
                              className="text-danger"
                              onClick={() =>
                                archiveMutation.mutate({
                                  id: s._id,
                                  restore: false,
                                })
                              }
                            >
                              Archive
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onClick={() =>
                                archiveMutation.mutate({
                                  id: s._id,
                                  restore: true,
                                })
                              }
                            >
                              Restore
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit student" : "Add student"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-ink">Name</span>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Abebe Bikila"
                className="h-9 rounded-[6px] border-hairline"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-ink">
                Codeforces handle
              </span>
              <Input
                value={form.cfHandle}
                onChange={(e) => setForm({ ...form, cfHandle: e.target.value })}
                placeholder="e.g. tourist"
                className="h-9 rounded-[6px] border-hairline font-mono"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-ink">
                LeetCode username
              </span>
              <Input
                value={form.lcUsername}
                onChange={(e) =>
                  setForm({ ...form, lcUsername: e.target.value })
                }
                placeholder="e.g. neal_wu"
                className="h-9 rounded-[6px] border-hairline font-mono"
              />
            </label>

            {!editing ? (
              <label className="inline-flex items-center gap-2 text-[13px] text-muted-text cursor-pointer">
                <Checkbox
                  checked={checkHandles}
                  onCheckedChange={(v) => setCheckHandles(Boolean(v))}
                />
                Check handles exist online
              </label>
            ) : null}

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

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>Add many students</DialogTitle>
            <DialogDescription>
              Paste one student per line: Name, Codeforces handle, LeetCode
              username. Handles are optional — pasting spreadsheet columns
              works too. Preview before importing.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 mt-2">
            <textarea
              rows={6}
              value={bulkText}
              onChange={(e) => {
                setBulkText(e.target.value);
                setBulkPreview(null);
              }}
              placeholder={
                "Abebe Bikila, abebe_cf, abebe_lc\nSara Tesfaye, sara_cf"
              }
              className="w-full rounded-[6px] border border-hairline bg-paper px-3 py-2 font-mono text-[12px] text-ink placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-ink"
            />

            <label className="inline-flex items-center gap-2 text-[13px] text-muted-text cursor-pointer">
              <Checkbox
                checked={bulkCheck}
                onCheckedChange={(v) => {
                  setBulkCheck(Boolean(v));
                  setBulkPreview(null);
                }}
              />
              Check handles exist online (recommended)
            </label>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={!bulkText.trim() || bulkMutation.isPending}
                onClick={() => bulkMutation.mutate("preview")}
              >
                {bulkMutation.isPending &&
                bulkMutation.variables === "preview"
                  ? bulkCheck
                    ? "Checking handles..."
                    : "Checking..."
                  : "Preview"}
              </Button>
              {bulkPreview && bulkPreview.counts.valid > 0 ? (
                <Button
                  type="button"
                  disabled={bulkMutation.isPending}
                  onClick={() => bulkMutation.mutate("import")}
                >
                  {bulkMutation.isPending &&
                  bulkMutation.variables === "import"
                    ? "Importing..."
                    : `Import ${bulkPreview.counts.valid} student${
                        bulkPreview.counts.valid === 1 ? "" : "s"
                      }`}
                </Button>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                className="ml-auto"
                disabled={bulkMutation.isPending}
                onClick={() => setBulkOpen(false)}
              >
                Close
              </Button>
            </div>

            {bulkPreview ? (
              <div className="flex flex-col gap-2">
                <p className="text-[12px] text-muted-text tabular-nums">
                  {bulkPreview.counts.valid} valid ·{" "}
                  {bulkPreview.counts.duplicate} duplicate ·{" "}
                  {bulkPreview.counts.invalid} invalid
                  {bulkPreview.checkHandles
                    ? ""
                    : " · handles not checked"}
                </p>
                <div className="max-h-[320px] overflow-auto rounded-[10px] border border-hairline">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="h-[40px] border-b border-hairline bg-paper">
                        <th className="px-3 text-[12px] font-medium text-muted-text whitespace-nowrap">
                          Line
                        </th>
                        <th className="px-3 text-[12px] font-medium text-muted-text whitespace-nowrap">
                          Name
                        </th>
                        <th className="px-3 text-[12px] font-medium text-muted-text whitespace-nowrap">
                          CF handle
                        </th>
                        <th className="px-3 text-[12px] font-medium text-muted-text whitespace-nowrap">
                          LC username
                        </th>
                        <th className="px-3 text-[12px] font-medium text-muted-text text-right whitespace-nowrap">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {bulkPreview.rows.map((row) => (
                        <tr key={row.line} className="h-[44px]">
                          <td className="px-3 font-mono text-[12px] text-muted-text tabular-nums whitespace-nowrap">
                            {row.line}
                          </td>
                          <td className="px-3 text-[13px] text-ink whitespace-nowrap">
                            {row.name}
                          </td>
                          <td className="px-3 font-mono text-[12px] text-muted-text whitespace-nowrap">
                            {row.cfHandle || "—"}
                          </td>
                          <td className="px-3 font-mono text-[12px] text-muted-text whitespace-nowrap">
                            {row.lcUsername || "—"}
                          </td>
                          <td className="px-3 text-right whitespace-nowrap">
                            <span className="flex flex-col items-end gap-0.5">
                              {row.status === "valid" ? (
                                row.checked ||
                                (!row.cfHandle && !row.lcUsername) ? (
                                  <span className="text-[12px] font-medium text-solved">
                                    Valid
                                  </span>
                                ) : (
                                  <span className="text-[12px] text-muted-text">
                                    Not checked
                                  </span>
                                )
                              ) : row.status === "duplicate" ? (
                                <span className="text-[12px] font-medium text-late">
                                  Duplicate
                                </span>
                              ) : (
                                <span className="text-[12px] font-medium text-danger">
                                  Invalid
                                </span>
                              )}
                              {row.errors?.map((err) => (
                                <span
                                  key={err}
                                  className="text-[11px] text-danger"
                                >
                                  {err}
                                </span>
                              ))}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
