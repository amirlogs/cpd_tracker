import { connectDB } from "@/lib/db";
import Student from "@/models/Student";
import Problem from "@/models/Problem";
import Assignment from "@/models/Assignment";
import Solve from "@/models/Solve";
import { getSyncStatus, triggerStaleSyncIfNeeded } from "@/services/sync";

/**
 * Builds the progress grid (active students x assignment problems) and
 * triggers a non-blocking background sync if global sync data is stale.
 *
 * @param {{ assignmentId?: string }} [options]
 */
export async function getProgressGrid({ assignmentId } = {}) {
  await connectDB();
  void triggerStaleSyncIfNeeded().catch(() => {});

  const [assignments, students, allProblems, solves, syncState] =
    await Promise.all([
      Assignment.find({}).sort({ createdAt: -1 }).lean(),
      Student.find({ active: true }).sort({ name: 1 }).lean(),
      Problem.find({}).sort({ createdAt: 1 }).lean(),
      Solve.find({}).lean(),
      getSyncStatus(),
    ]);

  const selectedAssignment = assignmentId
    ? assignments.find((a) => String(a._id) === assignmentId) || null
    : assignments[0] || null;

  const problemMap = new Map(allProblems.map((p) => [String(p._id), p]));

  const problems = selectedAssignment
    ? selectedAssignment.problemIds
        .map((id) => problemMap.get(String(id)))
        .filter(Boolean)
    : allProblems;

  const deadline = selectedAssignment?.deadline
    ? new Date(selectedAssignment.deadline)
    : null;

  /** @type {Map<string, any>} */
  const solveByKey = new Map();
  for (const s of solves) {
    solveByKey.set(`${String(s.studentId)}:${String(s.problemId)}`, s);
  }

  /** @type {Record<string, Record<string, { status: "solved" | "late" | "unsolved", manual: boolean, solvedAt: string | null }>>} */
  const cells = {};

  for (const student of students) {
    const sid = String(student._id);
    cells[sid] = {};

    for (const problem of problems) {
      const pid = String(problem._id);
      const solve = solveByKey.get(`${sid}:${pid}`);

      if (!solve || solve.manualState === "unsolved") {
        cells[sid][pid] = {
          status: "unsolved",
          manual: solve?.manualState === "unsolved",
          solvedAt: null,
        };
        continue;
      }

      const solvedAt = solve.solvedAt ? new Date(solve.solvedAt) : null;
      const isLate =
        Boolean(deadline && solvedAt && solvedAt.getTime() > deadline.getTime());

      cells[sid][pid] = {
        status: isLate ? "late" : "solved",
        manual: solve.source === "manual",
        solvedAt: solvedAt ? solvedAt.toISOString() : null,
      };
    }
  }

  return {
    assignments: assignments.map((a) => ({
      _id: String(a._id),
      title: a.title,
      deadline: a.deadline ? new Date(a.deadline).toISOString() : null,
      problemCount: a.problemIds.length,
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
    students: students.map((s) => ({
      _id: String(s._id),
      name: s.name,
      cfHandle: s.cfHandle,
      lcUsername: s.lcUsername,
    })),
    problems: problems.map((p) => ({
      _id: String(p._id),
      platform: p.platform,
      problemId: p.problemId,
      title: p.title,
      url: p.url,
    })),
    cells,
    lastSyncedAt: syncState?.lastFinishedAt
      ? new Date(syncState.lastFinishedAt).toISOString()
      : null,
  };
}

/**
 * Returns problems grouped by assignment with per-problem solved counts
 * across active students for the public Problems page.
 */
export async function getProblemsByAssignment() {
  await connectDB();

  const [assignments, students, problems, solves] = await Promise.all([
    Assignment.find({}).sort({ createdAt: -1 }).lean(),
    Student.find({ active: true }, { _id: 1 }).lean(),
    Problem.find({}).sort({ createdAt: -1 }).lean(),
    Solve.find({ manualState: { $ne: "unsolved" } }).lean(),
  ]);

  const activeStudentIds = new Set(students.map((s) => String(s._id)));
  const totalStudents = activeStudentIds.size;

  /** @type {Map<string, number>} */
  const solvedCounts = new Map();
  for (const s of solves) {
    if (!activeStudentIds.has(String(s.studentId))) continue;
    const pid = String(s.problemId);
    solvedCounts.set(pid, (solvedCounts.get(pid) || 0) + 1);
  }

  const problemMap = new Map(problems.map((p) => [String(p._id), p]));
  const assignedIds = new Set();

  const groups = assignments.map((a) => {
    const groupProblems = a.problemIds
      .map((id) => problemMap.get(String(id)))
      .filter(Boolean)
      .map((p) => {
        assignedIds.add(String(p._id));
        return {
          _id: String(p._id),
          platform: p.platform,
          problemId: p.problemId,
          title: p.title,
          url: p.url,
          solvedCount: solvedCounts.get(String(p._id)) || 0,
        };
      });

    const avgSolved =
      groupProblems.length > 0
        ? Math.round(
            groupProblems.reduce((sum, p) => sum + p.solvedCount, 0) /
              groupProblems.length
          )
        : 0;

    return {
      _id: String(a._id),
      title: a.title,
      deadline: a.deadline ? new Date(a.deadline).toISOString() : null,
      totalStudents,
      avgSolved,
      problems: groupProblems,
    };
  });

  const unassigned = problems
    .filter((p) => !assignedIds.has(String(p._id)))
    .map((p) => ({
      _id: String(p._id),
      platform: p.platform,
      problemId: p.problemId,
      title: p.title,
      url: p.url,
      solvedCount: solvedCounts.get(String(p._id)) || 0,
    }));

  if (unassigned.length > 0) {
    const avgSolved = Math.round(
      unassigned.reduce((sum, p) => sum + p.solvedCount, 0) / unassigned.length
    );
    groups.push({
      _id: "unassigned",
      title: "Other Problems",
      deadline: null,
      totalStudents,
      avgSolved,
      problems: unassigned,
    });
  }

  return groups;
}
