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
  const [sessionId, setSessionId] = useState(null);
  const [search, setSearch] = useState("");
  const [statuses, setStatuses] = useState({});
  const [dirty, setDirty] = useState(false);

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

  const openSessionMutation = useMutation({
    mutationFn: async (dateStr) => {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: dateStr }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to open session");
      return json.session;
    },
    onSuccess: async (session) => {
      setSessionId(session._id);
      const res = await fetch(`/api/attendance?sessionId=${session._id}`);
      const json = await res.json().catch(() => ({}));
      const next = {};
      for (const r of json.records || []) {
        next[r.studentId] = r.status;
      }
      setStatuses(next);
      setDirty(false);
      queryClient.invalidateQueries({ queryKey: ["admin-sessions"] });
    },
    onError: (err) => toast.error(err.message),
  });

  useEffect(() => {
    if (selectedDate) {
      openSessionMutation.mutate(selectedDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!sessionId) throw new Error("No session selected");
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

      const res = await fetch("/api/attendance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, records }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to save attendance");
      return json;
    },
    onSuccess: (res) => {
      setDirty(false);
      toast.success(`Attendance saved (${res.saved} students)`);
      queryClient.invalidateQueries({ queryKey: ["admin-sessions"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const students = (studentsQuery.data?.students || []).filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      (s.cfHandle || "").toLowerCase().includes(q) ||
      (s.lcUsername || "").toLowerCase().includes(q)
    );
  });

  function markAllPresent() {
    const next = { ...statuses };
    for (const s of studentsQuery.data?.students || []) {
      next[s._id] = "present";
    }
    setStatuses(next);
    setDirty(true);
  }

  const sessions = sessionsQuery.data?.sessions || [];

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6 pb-28 flex flex-col gap-5">
        <PageHeader
          eyebrow="Admin"
          title="Take attendance"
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
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="h-[34px] px-2.5 rounded-[8px] border border-hairline bg-surface text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-ink"
                >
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
              {students.map((student) => {
                const current = statuses[student._id] || null;
                return (
                  <li
                    key={student._id}
                    className="px-4 min-h-[52px] py-2 flex items-center justify-between gap-4 hover:bg-paper/60 transition-colors duration-120"
                  >
                    <StudentCell
                      name={student.name}
                      cfHandle={student.cfHandle}
                      lcUsername={student.lcUsername}
                    />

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
            {selectedDate} · {studentsQuery.data?.students?.length || 0}{" "}
            students
            {dirty ? " · Unsaved changes" : ""}
          </span>
          <Button
            type="button"
            disabled={saveMutation.isPending || !sessionId}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    </div>
  );
}
