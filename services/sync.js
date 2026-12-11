import { connectDB } from "@/lib/db";
import Student from "@/models/Student";
import Problem from "@/models/Problem";
import Solve from "@/models/Solve";
import SyncState from "@/models/SyncState";
import { getSolvedCF } from "@/services/codeforces";
import { getSolvedLC } from "@/services/leetcode";

const CF_DELAY_MS = 2000;
const STALE_SYNC_MS = 10 * 60 * 1000;
const LOCK_TIMEOUT_MS = 15 * 60 * 1000;

/**
 * Sleeps for the given number of milliseconds.
 * @param {number} ms
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Pure matching function: determines which new "auto" solves should be inserted
 * for a student given the tracked problems, existing Solve records, and fetched
 * Codeforces/LeetCode solve maps.
 *
 * Rules:
 * - Only problems in `problems` are considered.
 * - Any existing Solve record (auto, manual "solved", or manual "unsolved")
 *   blocks insertion so manual overrides are never overwritten or re-added.
 *
 * @param {{
 *   problems: Array<{ _id: any, platform: "codeforces" | "leetcode", problemId: string }>,
 *   existingSolves: Array<{ problemId: any, source?: string, manualState?: string | null }>,
 *   cfSolvedMap: Map<string, Date>,
 *   lcSolvedMap: Map<string, Date>
 * }} params
 * @returns {Array<{ problemId: any, solvedAt: Date, source: "auto", manualState: null }>}
 */
export function computeSolvesToInsert({
  problems,
  existingSolves,
  cfSolvedMap,
  lcSolvedMap,
}) {
  const existingProblemIds = new Set(
    existingSolves.map((s) => String(s.problemId))
  );

  const toInsert = [];

  for (const problem of problems) {
    const pid = String(problem._id);
    if (existingProblemIds.has(pid)) {
      continue;
    }

    const solvedAt =
      problem.platform === "codeforces"
        ? cfSolvedMap.get(problem.problemId)
        : lcSolvedMap.get(problem.problemId);

    if (solvedAt instanceof Date && !Number.isNaN(solvedAt.getTime())) {
      toInsert.push({
        problemId: problem._id,
        solvedAt,
        source: "auto",
        manualState: null,
      });
    }
  }

  return toInsert;
}

/**
 * Syncs a single student's Codeforces and LeetCode submissions against tracked problems.
 * Never throws; records `lastSyncAt` on success and `syncError` on failure.
 *
 * @param {any} studentDoc
 * @param {Array<any>} problems
 * @returns {Promise<{ studentId: string, inserted: number, error: string | null }>}
 */
async function syncOneStudent(studentDoc, problems) {
  const errors = [];
  let cfSolvedMap = new Map();
  let lcSolvedMap = new Map();

  if (studentDoc.cfHandle) {
    try {
      cfSolvedMap = await getSolvedCF(studentDoc.cfHandle);
    } catch (err) {
      errors.push(
        `CF: ${err instanceof Error ? err.message : "Failed to fetch"}`
      );
    }
  }

  if (studentDoc.lcUsername) {
    try {
      lcSolvedMap = await getSolvedLC(studentDoc.lcUsername);
    } catch (err) {
      errors.push(
        `LC: ${err instanceof Error ? err.message : "Failed to fetch"}`
      );
    }
  }

  const existingSolves = await Solve.find(
    { studentId: studentDoc._id },
    { problemId: 1, source: 1, manualState: 1 }
  ).lean();

  const newSolves = computeSolvesToInsert({
    problems,
    existingSolves,
    cfSolvedMap,
    lcSolvedMap,
  });

  let inserted = 0;
  if (newSolves.length > 0) {
    const docs = newSolves.map((s) => ({
      ...s,
      studentId: studentDoc._id,
    }));
    try {
      const res = await Solve.insertMany(docs, { ordered: false });
      inserted = res.length;
    } catch (err) {
      // Ignore duplicate key errors if another sync ran concurrently
      if (err?.code !== 11000 && !err?.writeErrors) {
        errors.push(
          `DB: ${err instanceof Error ? err.message : "Failed to save solves"}`
        );
      }
    }
  }

  const syncError = errors.length > 0 ? errors.join("; ") : null;
  const update = syncError
    ? { $set: { syncError } }
    : { $set: { lastSyncAt: new Date(), syncError: null } };

  await Student.updateOne({ _id: studentDoc._id }, update);

  return {
    studentId: String(studentDoc._id),
    inserted,
    error: syncError,
  };
}

/**
 * Syncs a single student by ID.
 * @param {string} studentId
 * @returns {Promise<{ ok: boolean, inserted: number, error: string | null }>}
 */
export async function syncStudentById(studentId) {
  await connectDB();
  const student = await Student.findById(studentId).lean();
  if (!student) {
    throw new Error("Student not found");
  }
  const problems = await Problem.find({}).lean();
  const result = await syncOneStudent(student, problems);
  return {
    ok: !result.error,
    inserted: result.inserted,
    error: result.error,
  };
}

/**
 * Runs a sequential global sync of all active students, guarded by `SyncState`.
 * @returns {Promise<{ started: boolean, reason?: string, totalStudents?: number, inserted?: number, failures?: number }>}
 */
export async function syncAllStudents() {
  await connectDB();

  await SyncState.updateOne(
    { key: "global" },
    { $setOnInsert: { key: "global", running: false } },
    { upsert: true }
  );

  const staleCutoff = new Date(Date.now() - LOCK_TIMEOUT_MS);
  const acquired = await SyncState.findOneAndUpdate(
    {
      key: "global",
      $or: [{ running: false }, { lastRunAt: { $lt: staleCutoff } }],
    },
    { $set: { running: true, lastRunAt: new Date() } },
    { returnDocument: "after" }
  );

  if (!acquired) {
    return { started: false, reason: "already_running" };
  }

  try {
    const [students, problems] = await Promise.all([
      Student.find({ active: true }).lean(),
      Problem.find({}).lean(),
    ]);

    let totalInserted = 0;
    let failures = 0;
    let sawCFRequest = false;

    for (const student of students) {
      if (student.cfHandle && sawCFRequest) {
        await sleep(CF_DELAY_MS);
      }
      if (student.cfHandle) {
        sawCFRequest = true;
      }

      const res = await syncOneStudent(student, problems);
      totalInserted += res.inserted;
      if (res.error) {
        failures += 1;
      }
    }

    return {
      started: true,
      totalStudents: students.length,
      inserted: totalInserted,
      failures,
    };
  } finally {
    await SyncState.updateOne(
      { key: "global" },
      { $set: { running: false, lastFinishedAt: new Date() } }
    );
  }
}

/**
 * Checks if the last global sync finished more than 10 minutes ago and none is
 * currently running. If stale, starts `syncAllStudents()` in the background
 * without blocking the caller.
 */
export async function triggerStaleSyncIfNeeded() {
  await connectDB();
  const state = await SyncState.findOne({ key: "global" }).lean();

  if (state?.running) {
    return false;
  }

  if (state?.lastFinishedAt) {
    const ageMs = Date.now() - new Date(state.lastFinishedAt).getTime();
    if (ageMs <= STALE_SYNC_MS) {
      return false;
    }
  }

  void syncAllStudents().catch(() => {});
  return true;
}

/**
 * Returns the global SyncState document.
 */
export async function getSyncStatus() {
  await connectDB();
  return SyncState.findOne({ key: "global" }).lean();
}
