"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = [
  { key: "present", letter: "P", activeCls: "bg-solved-container text-solved" },
  { key: "late", letter: "L", activeCls: "bg-late-container text-late" },
  { key: "absent", letter: "A", activeCls: "bg-danger-container text-danger" },
  {
    key: "excused",
    letter: "E",
    activeCls: "bg-surface-container text-foreground",
  },
];

export default function AdminAttendancePage() {
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(() =>
    format(new Date(), "yyyy-MM-dd")
  );
  const [sessionId, setSessionId] = useState(null);
  const [search, setSearch] = useState("");
  const [statuses, setStatuses] = useState({});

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
  }

  const sessions = sessionsQuery.data?.sessions || [];

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <main
        className="flex-1 w-full mx-auto px-4 md:px-8 py-6 md:py-8 pb-24 flex flex-col gap-5"
        style={{ maxWidth: "1100px" }}
      >
        <PageHeader
          title="Take attendance"
          actions={
            <>
              <Input
                type="date"
                aria-label="Session date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-40 tabular-nums"
              />
              {sessions.length > 0 ? (
                <select
                  aria-label="Past sessions"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="h-9 px-2.5 rounded-md border border-input bg-background text-[13px] text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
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
              <div className="relative flex items-center">
                <Search
                  size={14}
                  className="text-muted-foreground absolute left-2.5 pointer-events-none"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  placeholder="Filter students..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-48 pl-8"
                />
              </div>
              <Button type="button" variant="outline" onClick={markAllPresent}>
                Mark all present
              </Button>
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
            className="border border-border rounded-lg overflow-hidden bg-background"
          >
            <ul className="divide-y divide-border">
              {students.map((student) => {
                const current = statuses[student._id] || null;
                const handle = student.cfHandle || student.lcUsername;
                return (
                  <li
                    key={student._id}
                    className="px-4 h-11 flex items-center justify-between gap-4 hover:bg-surface-low transition-colors duration-150"
                  >
                    <span className="font-medium text-foreground whitespace-nowrap truncate">
                      {student.name}
                      {handle ? (
                        <span className="font-mono text-[12px] font-normal text-muted-foreground ml-2">
                          {handle}
                        </span>
                      ) : null}
                    </span>

                    <div
                      className="inline-flex rounded-md border border-border bg-surface-low p-0.5 gap-0.5 shrink-0"
                      role="group"
                      aria-label={`Status for ${student.name}`}
                    >
                      {STATUS_OPTIONS.map((opt) => {
                        const active = current === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() =>
                              setStatuses((prev) => ({
                                ...prev,
                                [student._id]: opt.key,
                              }))
                            }
                            className={cn(
                              "px-2.5 py-0.5 rounded-sm text-[12px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              active
                                ? opt.activeCls
                                : "text-muted-foreground hover:text-foreground"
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

      <div className="sticky bottom-0 z-20 bg-background border-t border-border px-4 md:px-8 py-3">
        <div
          className="mx-auto flex items-center justify-between gap-4"
          style={{ maxWidth: "1100px" }}
        >
          <span className="text-[12px] text-muted-foreground tabular-nums">
            {selectedDate} · {studentsQuery.data?.students?.length || 0}{" "}
            students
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
