import mongoose from "mongoose";
import Student from "../models/Student.js";
import Problem from "../models/Problem.js";
import Assignment from "../models/Assignment.js";
import Session from "../models/Session.js";
import Attendance from "../models/Attendance.js";
import SyncState from "../models/SyncState.js";

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error("Error: MONGO_URI environment variable is required.");
  console.error("Run with: node --env-file=.env.local scripts/seed.mjs");
  process.exit(1);
}

const sampleStudents = [
  { name: "Aarav Mehta", cfHandle: "tourist", lcUsername: "neal_wu" },
  { name: "Sofia Chen", cfHandle: "Benq", lcUsername: "lee215" },
  { name: "Lucas Novak", cfHandle: "jiangly", lcUsername: "votrubac" },
  { name: "Maya Patel", cfHandle: "Um_nik", lcUsername: "stefanpochmann" },
  { name: "Ethan Brooks", cfHandle: "Petr", lcUsername: "" },
];

const sampleProblems = [
  {
    platform: "leetcode",
    problemId: "two-sum-ii-input-array-is-sorted",
    title: "Two Sum II — Input Array Is Sorted",
    url: "https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/",
  },
  {
    platform: "codeforces",
    problemId: "580C",
    title: "Kefa and Park",
    url: "https://codeforces.com/problemset/problem/580/C",
  },
  {
    platform: "leetcode",
    problemId: "course-schedule",
    title: "Course Schedule",
    url: "https://leetcode.com/problems/course-schedule/",
  },
  {
    platform: "codeforces",
    problemId: "1800A",
    title: "Is It a Cat?",
    url: "https://codeforces.com/contest/1800/problem/A",
  },
];

async function seed() {
  await mongoose.connect(MONGO_URI);

  const students = [];
  for (const s of sampleStudents) {
    const doc = await Student.findOneAndUpdate(
      { name: s.name },
      { $setOnInsert: s },
      { upsert: true, new: true }
    );
    students.push(doc);
  }

  const problems = [];
  for (const p of sampleProblems) {
    const doc = await Problem.findOneAndUpdate(
      { platform: p.platform, problemId: p.problemId },
      { $setOnInsert: p },
      { upsert: true, new: true }
    );
    problems.push(doc);
  }

  const deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await Assignment.findOneAndUpdate(
    { title: "Week 1: Trees & Graph Traversal" },
    {
      $setOnInsert: {
        title: "Week 1: Trees & Graph Traversal",
        problemIds: problems.map((p) => p._id),
        deadline,
      },
    },
    { upsert: true, new: true }
  );

  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);

  const session = await Session.findOneAndUpdate(
    { date: todayUtc },
    { $setOnInsert: { date: todayUtc, title: "Intro Session" } },
    { upsert: true, new: true }
  );

  const statuses = ["present", "present", "late", "present", "absent"];
  for (let i = 0; i < students.length; i++) {
    await Attendance.findOneAndUpdate(
      { sessionId: session._id, studentId: students[i]._id },
      { $setOnInsert: { status: statuses[i % statuses.length] } },
      { upsert: true, new: true }
    );
  }

  await SyncState.findOneAndUpdate(
    { key: "global" },
    { $setOnInsert: { key: "global", running: false } },
    { upsert: true, new: true }
  );

  console.log(
    `Seed complete: ${students.length} students, ${problems.length} problems, 1 assignment, 1 session.`
  );
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
