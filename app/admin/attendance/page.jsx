"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/PageHeader";
import { StudentCell } from "@/components/data/StudentCell";
import { SearchInput } from "@/components/data/SearchInput";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = [
  { key: "present", letter: "P", activeCls: "bg-solved text-surface" },
  { key: "late", letter: "L", activeCls: "bg-late text-ink" },
  { key: "absent", letter: "A", activeCls: "bg-danger text-surface" },
  { key: "excused", letter: "E", activeCls: "bg-ink text-surface" },
];

export default function AdminAttendancePage() {
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(() =>
    format(new Date(), "yyyy-MM-dd")
  );
  const [existingSession, setExistingSession] = useState(null);
  const [search, setSearch] = useState("");
  const [statuses, setStatuses] = useState({});
  const [dirty, setDirty] = useState(false);
  const [savedBanner, setSavedBanner] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const studentsQuery = useQuery({
    queryKey: ["admin-students-active"],
    queryFn: async () => {
      const res = await fetch("/api/students");
      if (!res.ok) throw new Error("Failed to load students");
      return res.json();
    },
  });

  const sessionsQuery = useQuery({
    queryKey: ["admin-sessions"],
    queryFn: async () => {
      const res = await fetch("/api/sessions");
      if (!res.ok) throw new Error("Failed to load sessions");
      return res.json();
    },
  });

  useEffect(() => {
    let cancelled = false;

    async function loadDateSession() {
      setSavedBanner("");
      try {
        const res = await fetch(`/api/sessions?date=${selectedDate}`);
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;

        setExistingSession(json.session || null);
        const next = {};
        for (const r of json.records || []) {
          next[r.studentId] = r.status;
        }
        setStatuses(next);
        setDirty(false);
      } catch {
        if (!cancelled) {
          setExistingSession(null);
          setStatuses({});
        }
      }
    }

    if (selectedDate) {
      loadDateSession();
    }
    return () => {
      cancelled = true;
    };
  }, [selectedDate]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const students = studentsQuery.data?.students || [];
      const records = students
        .filter((s) => statuses[s._id])
        .map((s) => ({
          studentId: s._id,
          status: statuses[s._id],
        }));

      if (records.length === 0) {
        throw new Error("Mark at least one student before saving");
      }

      const wasExisting = Boolean(existingSession);

      let targetSessionId = existingSession?._id;
      if (!targetSessionId) {
        const createRes = await fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ date: selectedDate }),
        });
        const createJson = await createRes.json().catch(() => ({}));
        if (!createRes.ok) {
          throw new Error(createJson.error || "Failed to create session");
        }
        targetSessionId = createJson.session._id;
        setExistingSession(createJson.session);
      }

      const res = await fetch("/api/attendance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: targetSessionId, records }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to save attendance");
      return { ...json, wasExisting };
    },
    onSuccess: (res) => {
      setDirty(false);
      setConfirmOpen(false);
      const msg = res.wasExisting
        ? `Attendance updated (${res.saved} students)`
        : `Attendance saved (${res.saved} students)`;
      setSavedBanner(msg);
      toast.success(msg);
      queryClient.invalidateQueries({ queryKey: ["admin-sessions"] });
    },
    onError: (err) => {
      setConfirmOpen(false);
      toast.error(err.message);
    },
  });

  function handleSaveClick() {
    if (existingSession) {
      setConfirmOpen(true);
    } else {
      saveMutation.mutate();
    }
  }

  function markAllPresent() {
    const next = { ...statuses };
    for (const s of studentsQuery.data?.students || []) {
      next[s._id] = "present";
    }
    setStatuses(next);
    setDirty(true);
    setSavedBanner("");
  }

  function clearMarks() {
    setStatuses({});
    setDirty(true);
    setSavedBanner("");
  }

  const students = (studentsQuery.data?.students || []).filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      (s.cfHandle || "").toLowerCase().includes(q) ||
      (s.lcUsername || "").toLowerCase().includes(q)
    );
  });

  const sessions = sessionsQuery.data?.sessions || [];
  const markedCount = Object.keys(statuses).length;

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6 pb-28 flex flex-col gap-5">
        <PageHeader
          eyebrow="Admin"
          title="Take attendance"
          subtitle={
            <span className="inline-flex items-center gap-2">
              {existingSession ? (
                <span className="inline-flex items-center gap-1.5 text-ink font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-late" />
                  Editing existing session ({selectedDate})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-solved font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-solved" />
                  New session ({selectedDate})
                </span>
              )}
              {savedBanner ? (
                <span className="text-solved font-medium">· {savedBanner}</span>
              ) : null}
            </span>
          }
          actions={
            <>
              <Input
                type="date"
                aria-label="Session date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-40 h-[34px] rounded-[8px] border-hairline tabular-nums"
              />
              {sessions.length > 0 ? (
                <select
                  aria-label="Past sessions"
                  value={existingSession ? selectedDate : ""}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  className="h-[34px] px-2.5 rounded-[8px] border border-hairline bg-surface text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-ink"
                >
                  <option value="" disabled>
                    Open past session...
                  </option>
                  {sessions.map((sess) => {
                    const d = format(new Date(sess.date), "yyyy-MM-dd");
                    return (
                      <option key={sess._id} value={d}>
                        {format(new Date(sess.date), "MMM d, yyyy")} (
                        {sess.markedCount} marked)
                      </option>
                    );
                  })}
                </select>
              ) : null}
              <SearchInput
                placeholder="Filter students..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-48"
              />
              <Button type="button" variant="outline" onClick={markAllPresent}>
                Mark all present
              </Button>
              <Button type="button" variant="outline" onClick={clearMarks}>
                Clear
              </Button>
              <a
                href="/api/export/attendance"
                className="h-[34px] px-3 rounded-[8px] border border-hairline bg-surface text-[13px] font-medium text-ink inline-flex items-center gap-1.5 hover:bg-paper transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
              >
                <Download size={14} strokeWidth={1.75} aria-hidden="true" />
                Export CSV
              </a>
            </>
          }
        />

        {studentsQuery.error ? (
          <ErrorState message={studentsQuery.error.message} />
        ) : students.length === 0 ? (
          <EmptyState
            title="No active students"
            description="Add students in the Students tab first."
          />
        ) : (
          <section
            aria-label="Student attendance checklist"
            className="rounded-[10px] border border-hairline bg-surface overflow-hidden"
          >
            <ul className="divide-y divide-hairline">
              {students.map((student, idx) => {
                const current = statuses[student._id] || null;
                return (
                  <li
                    key={student._id}
                    className="px-4 min-h-[52px] py-2 flex items-center justify-between gap-4 hover:bg-paper/60 transition-colors duration-120"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 text-right font-mono text-[12px] text-muted-text tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <StudentCell
                        name={student.name}
                        cfHandle={student.cfHandle}
                        lcUsername={student.lcUsername}
                      />
                    </div>

                    <div
                      className="inline-flex rounded-[8px] border border-hairline bg-paper p-0.5 gap-0.5 shrink-0"
                      role="group"
                      aria-label={`Status for ${student.name}`}
                    >
                      {STATUS_OPTIONS.map((opt) => {
                        const active = current === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => {
                              setStatuses((prev) => ({
                                ...prev,
                                [student._id]: opt.key,
                              }));
                              setDirty(true);
                              setSavedBanner("");
                            }}
                            className={cn(
                              "w-8 h-8 rounded-[6px] font-mono text-[12px] font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink",
                              active
                                ? opt.activeCls
                                : "text-muted-text hover:text-ink"
                            )}
                          >
                            {opt.letter}
                          </button>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>

      <div className="sticky bottom-14 md:bottom-0 z-30 bg-surface border-t border-hairline px-4 md:px-6 py-3">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4">
          <span className="text-[12px] text-muted-text tabular-nums">
            {selectedDate} · {markedCount} /{" "}
            {studentsQuery.data?.students?.length || 0} marked
            {dirty ? " · Unsaved changes" : ""}
          </span>
          <Button
            type="button"
            disabled={saveMutation.isPending || markedCount === 0}
            onClick={handleSaveClick}
          >
            {saveMutation.isPending
              ? "Saving..."
              : existingSession
                ? "Update attendance"
                : "Save attendance"}
          </Button>
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Update existing attendance?</DialogTitle>
          </DialogHeader>
          <p className="text-[13px] text-muted-text">
            A session already exists for <strong>{selectedDate}</strong>. Saving
            will update the attendance marks for {markedCount} students.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending ? "Updating..." : "Confirm update"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
