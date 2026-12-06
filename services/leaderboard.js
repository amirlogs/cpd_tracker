import { connectDB } from "@/lib/db";
import { env } from "@/lib/env";
import { getWeekBoundsInTimeZone } from "@/lib/dates";
import Student from "@/models/Student";
import Problem from "@/models/Problem";
import Assignment from "@/models/Assignment";
import Solve from "@/models/Solve";
import { getAttendancePercentMap } from "@/services/attendance";
import { getSyncStatus, triggerStaleSyncIfNeeded } from "@/services/sync";

/**
 * Computes the ranked leaderboard for the given filter:
 * - "all": all tracked problems
 * - "week": solves within current Mon-Sun in bootcamp timezone
 * - "assignment": problems belonging to `assignmentId`
 *
 * Tie-break: earlier last-solve time ranks higher.
 *
 * @param {{ filter?: "all" | "week" | "assignment", assignmentId?: string }} [options]
 */
export async function getLeaderboard({ filter = "all", assignmentId } = {}) {
  await connectDB();
  void triggerStaleSyncIfNeeded().catch(() => {});

  const [students, problems, assignments, solves, attendancePctMap, syncState] =
    await Promise.all([
      Student.find({ active: true }).sort({ name: 1 }).lean(),
      Problem.find({}, { _id: 1 }).lean(),
      Assignment.find({}, { _id: 1, title: 1, problemIds: 1 })
        .sort({ createdAt: -1 })
        .lean(),
      Solve.find({ manualState: { $ne: "unsolved" } }).lean(),
      getAttendancePercentMap(),
      getSyncStatus(),
    ]);

  const trackedProblemIds = new Set(problems.map((p) => String(p._id)));

  let allowedProblemIds = trackedProblemIds;
  let totalProblems = trackedProblemIds.size;
  let selectedAssignment = null;

  if (filter === "assignment") {
    selectedAssignment =
      assignments.find((a) => String(a._id) === assignmentId) ||
      assignments[0] ||
      null;
    allowedProblemIds = new Set(
      (selectedAssignment?.problemIds || [])
        .map((id) => String(id))
        .filter((id) => trackedProblemIds.has(id))
    );
    totalProblems = allowedProblemIds.size;
  }

  const weekBounds =
    filter === "week" ? getWeekBoundsInTimeZone(env.BOOTCAMP_TIMEZONE) : null;

  /** @type {Map<string, { solvedCount: number, lastSolvedAt: Date | null }>} */
  const statsByStudent = new Map();

  for (const s of solves) {
    const pid = String(s.problemId);
    if (!allowedProblemIds.has(pid)) continue;

    const solvedAt = s.solvedAt ? new Date(s.solvedAt) : null;
    if (weekBounds) {
      if (!solvedAt) continue;
      if (solvedAt < weekBounds.start || solvedAt > weekBounds.end) continue;
    }

    const sid = String(s.studentId);
    const cur = statsByStudent.get(sid) || {
      solvedCount: 0,
      lastSolvedAt: null,
    };
    cur.solvedCount += 1;
    if (solvedAt && (!cur.lastSolvedAt || solvedAt > cur.lastSolvedAt)) {
      cur.lastSolvedAt = solvedAt;
    }
    statsByStudent.set(sid, cur);
  }

  const rows = students.map((student) => {
    const sid = String(student._id);
    const stats = statsByStudent.get(sid) || {
      solvedCount: 0,
      lastSolvedAt: null,
    };
    const progressPct =
      totalProblems > 0
        ? Math.round((stats.solvedCount / totalProblems) * 100)
        : 0;

    return {
      studentId: sid,
      name: student.name,
      cfHandle: student.cfHandle,
      lcUsername: student.lcUsername,
      solvedCount: stats.solvedCount,
      totalProblems,
      progressPct,
      lastSolvedAt: stats.lastSolvedAt ? stats.lastSolvedAt.toISOString() : null,
      attendancePct: attendancePctMap.get(sid) ?? null,
    };
  });

  rows.sort((a, b) => {
    if (b.solvedCount !== a.solvedCount) {
      return b.solvedCount - a.solvedCount;
    }
    if (a.lastSolvedAt && b.lastSolvedAt) {
      return (
        new Date(a.lastSolvedAt).getTime() - new Date(b.lastSolvedAt).getTime()
      );
    }
    if (a.lastSolvedAt) return -1;
    if (b.lastSolvedAt) return 1;
    return a.name.localeCompare(b.name);
  });

  const ranked = rows.map((row, idx) => ({
    rank: idx + 1,
    ...row,
  }));

  return {
    filter,
    assignments: assignments.map((a) => ({
      _id: String(a._id),
      title: a.title,
    })),
    selectedAssignmentId: selectedAssignment
      ? String(selectedAssignment._id)
      : null,
    lastSyncedAt: syncState?.lastFinishedAt
      ? new Date(syncState.lastFinishedAt).toISOString()
      : null,
    rows: ranked,
  };
}
