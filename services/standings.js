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
 * Converts a 0-based index into spreadsheet-style column letters (A, B, ..., Z, AA, ...).
 * @param {number} index
 * @returns {string}
 */
export function indexToLetter(index) {
  let n = index;
  let result = "";
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

/**
 * Picks the default assignment: nearest upcoming deadline (>= now), else newest by createdAt.
 * @param {Array<any>} assignments
 * @param {Date} [now=new Date()]
 */
export function pickDefaultAssignment(assignments, now = new Date()) {
  if (!assignments.length) return null;
  const nowMs = now.getTime();
  const upcoming = assignments
    .filter((a) => a.deadline && new Date(a.deadline).getTime() >= nowMs)
    .sort(
      (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
    );
  if (upcoming.length > 0) {
    return upcoming[0];
  }
  return [...assignments].sort(
    (a, b) =>
      new Date(b.createdAt || 0).getTime() -
      new Date(a.createdAt || 0).getTime()
  )[0];
}

/**
 * Pure computation of contest standings for a given scope, assignment, and optional "me" studentId.
 */
export function computeStandings({
  scope = "assignment",
  assignmentId,
  meStudentId = null,
  students,
  problems,
  assignments,
  solves,
  attendancePctMap,
  timeZone = "UTC",
  now = new Date(),
}) {
  const problemMap = new Map(problems.map((p) => [String(p._id), p]));

  const selectedAssignment = assignmentId
    ? assignments.find((a) => String(a._id) === String(assignmentId)) ||
      pickDefaultAssignment(assignments, now)
    : pickDefaultAssignment(assignments, now);

  const assignmentProblems = selectedAssignment
    ? (selectedAssignment.problemIds || [])
        .map((id) => problemMap.get(String(id)))
        .filter(Boolean)
        .map((p, idx) => ({
          _id: String(p._id),
          letter: indexToLetter(idx),
          platform: p.platform,
          problemId: p.problemId,
          title: p.title,
          url: p.url,
        }))
    : [];

  const deadline = selectedAssignment?.deadline
    ? new Date(selectedAssignment.deadline)
    : null;

  const weekBounds =
    scope === "week" ? getWeekBoundsInTimeZone(timeZone, now) : null;

  const trackedProblemIds = new Set(problems.map((p) => String(p._id)));
  const assignmentProblemIds = new Set(assignmentProblems.map((p) => p._id));

  /** @type {Map<string, any>} */
  const solveByKey = new Map();
  /** @type {Map<string, Array<any>>} */
  const solvesByStudent = new Map();

  for (const s of solves) {
    const sid = String(s.studentId);
    const pid = String(s.problemId);
    solveByKey.set(`${sid}:${pid}`, s);
    if (!solvesByStudent.has(sid)) {
      solvesByStudent.set(sid, []);
    }
    solvesByStudent.get(sid).push(s);
  }

  const totalProblems =
    scope === "assignment" ? assignmentProblems.length : trackedProblemIds.size;

  const rows = students.map((student) => {
    const sid = String(student._id);
    const studentSolves = solvesByStudent.get(sid) || [];

    let solvedCount = 0;
    let lastSolvedAt = null;
    /** @type {Record<string, { status: "solved" | "late" | "unsolved", manual: boolean, solvedAt: string | null }>} */
    const cells = {};

    if (scope === "assignment") {
      for (const prob of assignmentProblems) {
        const solve = solveByKey.get(`${sid}:${prob._id}`);
        if (!solve || solve.manualState === "unsolved") {
          cells[prob._id] = {
            status: "unsolved",
            manual: solve?.manualState === "unsolved",
            solvedAt: null,
          };
          continue;
        }

        solvedCount += 1;
        const solvedAt = solve.solvedAt ? new Date(solve.solvedAt) : null;
        if (solvedAt && (!lastSolvedAt || solvedAt > lastSolvedAt)) {
          lastSolvedAt = solvedAt;
        }

        const isLate = Boolean(
          deadline && solvedAt && solvedAt.getTime() > deadline.getTime()
        );

        cells[prob._id] = {
          status: isLate ? "late" : "solved",
          manual: solve.source === "manual",
          solvedAt: solvedAt ? solvedAt.toISOString() : null,
        };
      }
    } else {
      for (const solve of studentSolves) {
        if (solve.manualState === "unsolved") continue;
        const pid = String(solve.problemId);
        if (!trackedProblemIds.has(pid)) continue;

        const solvedAt = solve.solvedAt ? new Date(solve.solvedAt) : null;
        if (weekBounds) {
          if (!solvedAt) continue;
          if (solvedAt < weekBounds.start || solvedAt > weekBounds.end) {
            continue;
          }
        }

        solvedCount += 1;
        if (solvedAt && (!lastSolvedAt || solvedAt > lastSolvedAt)) {
          lastSolvedAt = solvedAt;
        }
      }
    }

    return {
      studentId: sid,
      name: student.name,
      cfHandle: student.cfHandle || "",
      lcUsername: student.lcUsername || "",
      solvedCount,
      totalProblems,
      lastSolvedAt: lastSolvedAt ? lastSolvedAt.toISOString() : null,
      attendancePct: attendancePctMap.get(sid) ?? null,
      cells,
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

  let you = null;
  if (meStudentId) {
    const youRow = ranked.find((r) => r.studentId === String(meStudentId));
    if (youRow) {
      const unsolvedAssignmentProblems = assignmentProblems.filter((p) => {
        if (scope === "assignment") {
          return youRow.cells[p._id]?.status === "unsolved";
        }
        const solve = solveByKey.get(`${youRow.studentId}:${p._id}`);
        return !solve || solve.manualState === "unsolved";
      });

      you = {
        studentId: youRow.studentId,
        name: youRow.name,
        rank: youRow.rank,
        totalStudents: ranked.length,
        solvedCount: youRow.solvedCount,
        totalProblems: youRow.totalProblems,
        attendancePct: youRow.attendancePct,
        nextToSolve: unsolvedAssignmentProblems.slice(0, 3).map((p) => ({
          _id: p._id,
          letter: p.letter,
          title: p.title,
          platform: p.platform,
          url: p.url,
        })),
        moreUnsolvedCount: Math.max(0, unsolvedAssignmentProblems.length - 3),
        hasAssignmentProblems: assignmentProblemIds.size > 0,
      };
    }
  }

  return {
    scope,
    assignments: assignments.map((a) => ({
      _id: String(a._id),
      title: a.title,
      deadline: a.deadline ? new Date(a.deadline).toISOString() : null,
      problemCount: (a.problemIds || []).length,
    })),
    selectedAssignment: selectedAssignment
      ? {
          _id: String(selectedAssignment._id),
          title: selectedAssignment.title,
          deadline: selectedAssignment.deadline
            ? new Date(selectedAssignment.deadline).toISOString()
            : null,
        }
      : null,
    problems: scope === "assignment" ? assignmentProblems : [],
    rows: ranked,
    you,
  };
}

/**
 * Loads DB records and computes contest standings, triggering a non-blocking
 * background sync if global sync data is older than 10 minutes.
 *
 * @param {{ scope?: "assignment" | "week" | "all", assignmentId?: string, meStudentId?: string | null }} [options]
 */
export async function getStandings({
  scope = "assignment",
  assignmentId,
  meStudentId = null,
} = {}) {
  await connectDB();
  void triggerStaleSyncIfNeeded().catch(() => {});

  const [students, problems, assignments, solves, attendancePctMap, syncState] =
    await Promise.all([
      Student.find({ active: true }).sort({ name: 1 }).lean(),
      Problem.find({}).lean(),
      Assignment.find({}).sort({ createdAt: -1 }).lean(),
      Solve.find({}).lean(),
      getAttendancePercentMap(),
      getSyncStatus(),
    ]);

  const result = computeStandings({
    scope,
    assignmentId,
    meStudentId,
    students,
    problems,
    assignments,
    solves,
    attendancePctMap,
    timeZone: env.BOOTCAMP_TZ,
  });

  return {
    ...result,
    lastSyncedAt: syncState?.lastFinishedAt
      ? new Date(syncState.lastFinishedAt).toISOString()
      : null,
  };
}
