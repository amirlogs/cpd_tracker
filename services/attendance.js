import { connectDB } from "@/lib/db";
import Student from "@/models/Student";
import Session from "@/models/Session";
import Attendance from "@/models/Attendance";
import { parseSessionDate } from "@/lib/dates";
import { getSyncStatus, triggerStaleSyncIfNeeded } from "@/services/sync";

/**
 * Computes attendance percentage per active student:
 * `(present + late) / (present + late + absent) * 100`
 * Excused sessions are excluded from the denominator.
 *
 * @returns {Promise<Map<string, number | null>>}
 */
export async function getAttendancePercentMap() {
  await connectDB();
  const records = await Attendance.find({}).lean();

  /** @type {Map<string, { attended: number, countable: number }>} */
  const counts = new Map();

  for (const r of records) {
    if (r.status === "excused") continue;
    const sid = String(r.studentId);
    const cur = counts.get(sid) || { attended: 0, countable: 0 };
    cur.countable += 1;
    if (r.status === "present" || r.status === "late") {
      cur.attended += 1;
    }
    counts.set(sid, cur);
  }

  /** @type {Map<string, number | null>} */
  const pctMap = new Map();
  for (const [sid, { attended, countable }] of counts.entries()) {
    pctMap.set(sid, countable > 0 ? Math.round((attended / countable) * 100) : null);
  }
  return pctMap;
}

/**
 * Returns the full public attendance matrix (active students x sessions)
 * along with each student's attendance percentage.
 */
export async function getAttendanceGrid({ month } = {}) {
  await connectDB();
  void triggerStaleSyncIfNeeded().catch(() => {});

  const [students, allSessions, records, pctMap, syncState] = await Promise.all([
    Student.find({ active: true }).sort({ name: 1 }).lean(),
    Session.find({}).sort({ date: 1 }).lean(),
    Attendance.find({}).lean(),
    getAttendancePercentMap(),
    getSyncStatus(),
  ]);

  const monthSet = new Set();
  for (const sess of allSessions) {
    monthSet.add(sess.date.toISOString().slice(0, 7));
  }
  const months = Array.from(monthSet).sort().reverse(); // newest month first in dropdown

  const selectedMonth =
    month === "all"
      ? "all"
      : month && monthSet.has(month)
        ? month
        : months[0] || "all";

  const sessions =
    selectedMonth === "all"
      ? allSessions
      : allSessions.filter(
          (sess) => sess.date.toISOString().slice(0, 7) === selectedMonth
        );

  /** @type {Record<string, Record<string, string>>} */
  const matrix = {};
  for (const s of students) {
    matrix[String(s._id)] = {};
  }

  for (const r of records) {
    const sid = String(r.studentId);
    const sessId = String(r.sessionId);
    if (matrix[sid]) {
      matrix[sid][sessId] = r.status;
    }
  }

  return {
    students: students.map((s) => ({
      _id: String(s._id),
      name: s.name,
      cfHandle: s.cfHandle,
      lcUsername: s.lcUsername,
      attendancePct: pctMap.get(String(s._id)) ?? null,
    })),
    sessions: sessions.map((sess) => ({
      _id: String(sess._id),
      date: sess.date.toISOString(),
      title: sess.title,
    })),
    months,
    selectedMonth,
    matrix,
    lastSyncedAt: syncState?.lastFinishedAt
      ? new Date(syncState.lastFinishedAt).toISOString()
      : null,
  };
}

/**
 * Lists all sessions with attendance counts for admin management.
 */
export async function listSessions() {
  await connectDB();
  const [sessions, records] = await Promise.all([
    Session.find({}).sort({ date: -1 }).lean(),
    Attendance.find({}).lean(),
  ]);

  const countBySession = new Map();
  for (const r of records) {
    const sid = String(r.sessionId);
    countBySession.set(sid, (countBySession.get(sid) || 0) + 1);
  }

  return sessions.map((s) => ({
    _id: String(s._id),
    date: s.date.toISOString(),
    title: s.title,
    markedCount: countBySession.get(String(s._id)) || 0,
  }));
}

/**
 * Finds or creates a session by YYYY-MM-DD date string.
 * @param {string} dateStr
 * @param {string} [title]
 */
export async function findOrCreateSession(dateStr, title = "") {
  await connectDB();
  const date = parseSessionDate(dateStr);
  const session = await Session.findOneAndUpdate(
    { date },
    { $setOnInsert: { date, title } },
    { upsert: true, new: true }
  ).lean();

  return {
    _id: String(session._id),
    date: session.date.toISOString(),
    title: session.title,
  };
}
