"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/PageHeader";
import { PlatformTag } from "@/components/data/PlatformTag";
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

export default function AdminProblemsPage() {
  const queryClient = useQueryClient();
  const [bulkText, setBulkText] = useState("");
  const [preview, setPreview] = useState(null);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [editingAssign, setEditingAssign] = useState(null);
  const [assignForm, setAssignForm] = useState({
    title: "",
    deadline: "",
    problemIds: [],
  });

  const problemsQuery = useQuery({
    queryKey: ["admin-problems"],
    queryFn: async () => {
      const res = await fetch("/api/problems");
      if (!res.ok) throw new Error("Failed to load problems");
      return res.json();
    },
  });

  const assignmentsQuery = useQuery({
    queryKey: ["admin-assignments"],
    queryFn: async () => {
      const res = await fetch("/api/assignments");
      if (!res.ok) throw new Error("Failed to load assignments");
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

  const saveAssignMutation = useMutation({
    mutationFn: async (payload) => {
      const url = editingAssign
        ? `/api/assignments/${editingAssign._id}`
        : "/api/assignments";
      const method = editingAssign ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to save assignment");
      return json;
    },
    onSuccess: () => {
      toast.success(
        editingAssign ? "Assignment updated" : "Assignment created"
      );
      setAssignDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admin-assignments"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteAssignMutation = useMutation({
    mutationFn: async (id) => {
      const res = await fetch(`/api/assignments/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete assignment");
    },
    onSuccess: () => {
      toast.success("Assignment deleted");
      queryClient.invalidateQueries({ queryKey: ["admin-assignments"] });
    },
    onError: (err) => toast.error(err.message),
  });

  function openNewAssignment() {
    setEditingAssign(null);
    setAssignForm({ title: "", deadline: "", problemIds: [] });
    setAssignDialogOpen(true);
  }

  function openEditAssignment(a) {
    setEditingAssign(a);
    setAssignForm({
      title: a.title,
      deadline: a.deadline ? format(new Date(a.deadline), "yyyy-MM-dd") : "",
      problemIds: (a.problemIds || []).map((p) =>
        typeof p === "string" ? p : p._id
      ),
    });
    setAssignDialogOpen(true);
  }

  function toggleProblemId(id) {
    setAssignForm((prev) => ({
      ...prev,
      problemIds: prev.problemIds.includes(id)
        ? prev.problemIds.filter((x) => x !== id)
        : [...prev.problemIds, id],
    }));
  }

  function handleSaveAssignment(e) {
    e.preventDefault();
    saveAssignMutation.mutate({
      title: assignForm.title,
      deadline: assignForm.deadline || null,
      problemIds: assignForm.problemIds,
    });
  }

  const problems = problemsQuery.data?.problems || [];
  const assignments = assignmentsQuery.data?.assignments || [];

  return (
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
      <PageHeader
        eyebrow="Admin"
        title="Problems & Assignments"
        actions={
          <>
            <a
              href="/api/export/grid"
              className="h-[34px] px-3 rounded-[8px] border border-hairline bg-surface text-[13px] font-medium text-ink inline-flex items-center gap-1.5 hover:bg-paper transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              <Download size={14} strokeWidth={1.75} aria-hidden="true" />
              Export Progress CSV
            </a>
            <Button onClick={openNewAssignment}>Create assignment</Button>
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
        <h2 className="text-[16px] font-medium text-ink">Assignments</h2>
        {assignmentsQuery.error ? (
          <ErrorState message={assignmentsQuery.error.message} />
        ) : assignments.length === 0 ? (
          <EmptyState
            title="No assignments yet"
            description="Create an assignment to group problems (order determines letters A, B, C...) and set a deadline."
          />
        ) : (
          <div className="rounded-[10px] border border-hairline bg-surface overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="h-[46px] border-b border-hairline bg-paper">
                  <th className="px-4 text-[12px] font-medium text-muted-text">
                    Title
                  </th>
                  <th className="px-4 text-[12px] font-medium text-muted-text text-right">
                    Problems
                  </th>
                  <th className="px-4 text-[12px] font-medium text-muted-text">
                    Deadline
                  </th>
                  <th className="px-4 text-[12px] font-medium text-muted-text text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {assignments.map((a) => (
                  <tr key={a._id} className="h-[52px] hover:bg-paper/60">
                    <td className="px-4 font-medium text-ink">{a.title}</td>
                    <td className="px-4 text-right font-mono text-[13px] tabular-nums text-ink">
                      {a.problemIds?.length || 0}
                    </td>
                    <td className="px-4 text-[12px] text-muted-text tabular-nums">
                      {a.deadline
                        ? format(new Date(a.deadline), "MMM d, yyyy")
                        : "No deadline"}
                    </td>
                    <td className="px-4 text-right">
                      <div className="inline-flex items-center gap-3 text-[12px] font-medium">
                        <button
                          type="button"
                          onClick={() => openEditAssignment(a)}
                          className="text-muted-text hover:text-ink"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAssignMutation.mutate(a._id)}
                          className="text-muted-text hover:text-danger"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingAssign ? "Edit assignment" : "Create assignment"}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={handleSaveAssignment}
            className="flex flex-col gap-4 mt-2"
          >
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-ink">Title</span>
              <Input
                required
                value={assignForm.title}
                onChange={(e) =>
                  setAssignForm({ ...assignForm, title: e.target.value })
                }
                placeholder="Week 1: Arrays & Two Pointers"
                className="h-9 rounded-[6px] border-hairline"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-ink">
                Deadline (optional)
              </span>
              <Input
                type="date"
                value={assignForm.deadline}
                onChange={(e) =>
                  setAssignForm({ ...assignForm, deadline: e.target.value })
                }
                className="h-9 rounded-[6px] border-hairline"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-ink">
                Problems ({assignForm.problemIds.length} selected)
              </span>
              <div className="max-h-56 overflow-y-auto border border-hairline rounded-[8px] divide-y divide-hairline">
                {problems.length === 0 ? (
                  <p className="p-3 text-[12px] text-muted-text">
                    Add problems above first.
                  </p>
                ) : (
                  problems.map((p) => (
                    <label
                      key={p._id}
                      className="flex items-center gap-3 px-3 py-2 hover:bg-paper cursor-pointer text-[13px]"
                    >
                      <Checkbox
                        checked={assignForm.problemIds.includes(p._id)}
                        onCheckedChange={() => toggleProblemId(p._id)}
                      />
                      <PlatformTag platform={p.platform} />
                      <span className="truncate text-ink">{p.title}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAssignDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveAssignMutation.isPending}>
                {saveAssignMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
