import { connectDB } from "@/lib/db";
import HelpRequest from "@/models/HelpRequest";
import Assignment from "@/models/Assignment";
import Solve from "@/models/Solve";

export { getHelpButtonState } from "@/lib/helpButton";

/**
 * Returns the given student's own help-request statuses keyed by problemId.
 * @param {string | null | undefined} studentId
 * @returns {Promise<Record<string, "open" | "resolved">>}
 */
export async function getMyHelpRequestMap(studentId) {
  if (!studentId) return {};
  await connectDB();
  const rows = await HelpRequest.find({ studentId }).lean();
  const map = {};
  for (const row of rows) {
    map[String(row.problemId)] = row.status;
  }
  return map;
}

/**
 * Returns every student's help-request statuses grouped by student, then
 * problem — used by the help wizard so any chosen identity's Step 2 list is
 * correct without extra fetches.
 * @returns {Promise<Record<string, Record<string, "open" | "resolved">>>}
 */
export async function getAllHelpRequestMap() {
  await connectDB();
  const rows = await HelpRequest.find({}).lean();
  const map = {};
  for (const row of rows) {
    const sid = String(row.studentId);
    if (!map[sid]) map[sid] = {};
    map[sid][String(row.problemId)] = row.status;
  }
  return map;
}

/**
 * Returns the number of currently open help requests (for the admin badge).
 * @returns {Promise<number>}
 */
export async function getOpenHelpCount() {
  await connectDB();
  return HelpRequest.countDocuments({ status: "open" });
}

/**
 * Returns all help requests for the admin queue, open first then newest first,
 * with populated student/problem, assignment titles, and an alreadySolved flag.
 */
export async function getHelpRequestsForAdmin() {
  await connectDB();

  const [requests, assignments, solves] = await Promise.all([
    HelpRequest.find({})
      .populate("studentId", "name cfHandle lcUsername active")
      .populate("problemId", "title platform problemId url")
      .sort({ requestedAt: -1 })
      .lean(),
    Assignment.find({}, { title: 1, problemIds: 1 }).lean(),
    Solve.find({ manualState: { $ne: "unsolved" } }, { studentId: 1, problemId: 1 }).lean(),
  ]);

  const titlesByProblem = new Map();
  for (const assignment of assignments) {
    for (const pid of assignment.problemIds || []) {
      const key = String(pid);
      if (!titlesByProblem.has(key)) titlesByProblem.set(key, []);
      titlesByProblem.get(key).push(assignment.title);
    }
  }

  const solvedKeys = new Set(
    solves.map((s) => `${String(s.studentId)}:${String(s.problemId)}`)
  );

  const mapped = requests.map((r) => {
    const student = r.studentId
      ? {
          _id: String(r.studentId._id),
          name: r.studentId.name,
          cfHandle: r.studentId.cfHandle || "",
          lcUsername: r.studentId.lcUsername || "",
          active: r.studentId.active !== false,
        }
      : null;
    const problem = r.problemId
      ? {
          _id: String(r.problemId._id),
          platform: r.problemId.platform,
          problemId: r.problemId.problemId,
          title: r.problemId.title,
          url: r.problemId.url,
        }
      : null;

    return {
      _id: String(r._id),
      student,
      problem,
      status: r.status,
      requestedAt: r.requestedAt ? new Date(r.requestedAt).toISOString() : null,
      resolvedAt: r.resolvedAt ? new Date(r.resolvedAt).toISOString() : null,
      assignmentTitles: problem
        ? titlesByProblem.get(problem._id) || []
        : [],
      alreadySolved: Boolean(
        student &&
          problem &&
          solvedKeys.has(`${student._id}:${problem._id}`)
      ),
    };
  });

  mapped.sort((a, b) => {
    const rank = (row) => (row.status === "open" ? 0 : 1);
    const diff = rank(a) - rank(b);
    if (diff !== 0) return diff;
    return new Date(b.requestedAt || 0).getTime() - new Date(a.requestedAt || 0).getTime();
  });

  return {
    requests: mapped,
    openCount: mapped.filter((row) => row.status === "open").length,
  };
}
