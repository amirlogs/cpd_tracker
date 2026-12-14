import mongoose from "mongoose";
import Student from "../models/Student.js";
import Problem from "../models/Problem.js";
import Assignment from "../models/Assignment.js";
import Session from "../models/Session.js";
import Attendance from "../models/Attendance.js";
import SyncState from "../models/SyncState.js";
import AdminCredential from "../models/AdminCredential.js";
import { hashPassword } from "../lib/passwordHash.js";

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error("Error: MONGO_URI environment variable is required.");
  console.error("Run with: node --env-file=.env.local scripts/seed.mjs");
  process.exit(1);
}

const sampleStudents = [
  { name: "Abebe Bikila", cfHandle: "tourist", lcUsername: "lee215" },
  { name: "Sofia Chen", cfHandle: "Benq", lcUsername: "lee215" },
  { name: "Lucas Novak", cfHandle: "jiangly", lcUsername: "votrubac" },
  { name: "Maya Patel", cfHandle: "Um_nik", lcUsername: "votrubac" },
  { name: "Ethan Brooks", cfHandle: "Petr", lcUsername: "" },
  { name: "Hana Takahashi", cfHandle: "Radewoosh", lcUsername: "" },
  { name: "Omar Farooq", cfHandle: "ecnerwala", lcUsername: "" },
  { name: "Chloe Dubois", cfHandle: "ksun48", lcUsername: "" },
  { name: "Liam O'Connor", cfHandle: "Errichto", lcUsername: "" },
  { name: "Zara Al-Mansoor", cfHandle: "maroonrk", lcUsername: "" },
  { name: "Dawit Tesfaye", cfHandle: "scott_wu", lcUsername: "" },
  { name: "Selamawit Girma", cfHandle: "rng_58", lcUsername: "" },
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
  {
    platform: "codeforces",
    problemId: "1915C",
    title: "Can I Square?",
    url: "https://codeforces.com/contest/1915/problem/C",
  },
  {
    platform: "leetcode",
    problemId: "number-of-islands",
    title: "Number of Islands",
    url: "https://leetcode.com/problems/number-of-islands/",
  },
  {
    platform: "codeforces",
    problemId: "4A",
    title: "Watermelon",
    url: "https://codeforces.com/problemset/problem/4/A",
  },
  {
    platform: "codeforces",
    problemId: "71A",
    title: "Way Too Long Words",
    url: "https://codeforces.com/problemset/problem/71/A",
  },
  {
    platform: "leetcode",
    problemId: "two-sum",
    title: "Two Sum",
    url: "https://leetcode.com/problems/two-sum/",
  },
  {
    platform: "leetcode",
    problemId: "valid-parentheses",
    title: "Valid Parentheses",
    url: "https://leetcode.com/problems/valid-parentheses/",
  },
  {
    platform: "codeforces",
    problemId: "231A",
    title: "Team",
    url: "https://codeforces.com/problemset/problem/231/A",
  },
  {
    platform: "leetcode",
    problemId: "maximum-subarray",
    title: "Maximum Subarray",
    url: "https://leetcode.com/problems/maximum-subarray/",
  },
  {
    platform: "leetcode",
    problemId: "k-step-array-simulation",
    title: "K-Step Array Simulation",
    url: "https://leetcode.com/problems/k-step-array-simulation/",
  },
  {
    platform: "leetcode",
    problemId: "sort-array-using-prefix-reversals-ii",
    title: "Sort Array Using Prefix Reversals II",
    url: "https://leetcode.com/problems/sort-array-using-prefix-reversals-ii/",
  },
  {
    platform: "leetcode",
    problemId: "first-unique-even-element",
    title: "First Unique Even Element",
    url: "https://leetcode.com/problems/first-unique-even-element/",
  },
];

async function seed() {
  await mongoose.connect(MONGO_URI);

  const students = [];
  for (const s of sampleStudents) {
    const doc = await Student.findOneAndUpdate(
      { name: s.name },
      { $setOnInsert: s },
      { upsert: true, returnDocument: "after" }
    );
    students.push(doc);
  }

  const problems = [];
  for (const p of sampleProblems) {
    const doc = await Problem.findOneAndUpdate(
      { platform: p.platform, problemId: p.problemId },
      { $setOnInsert: p },
      { upsert: true, returnDocument: "after" }
    );
    problems.push(doc);
  }

  const deadline = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  await Assignment.findOneAndUpdate(
    { title: "Week 1: Trees & Graph Traversal" },
    {
      $set: { problemIds: problems.map((p) => p._id) },
      $setOnInsert: {
        title: "Week 1: Trees & Graph Traversal",
        deadline,
      },
    },
    { upsert: true, returnDocument: "after" }
  );

  const statuses = ["present", "present", "late", "present", "absent", "excused"];
  for (let offset = 0; offset < 3; offset++) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - offset * 2);
    date.setUTCHours(0, 0, 0, 0);

    const session = await Session.findOneAndUpdate(
      { date },
      { $setOnInsert: { date, title: `Session ${3 - offset}` } },
      { upsert: true, returnDocument: "after" }
    );

    for (let i = 0; i < students.length; i++) {
      await Attendance.findOneAndUpdate(
        { sessionId: session._id, studentId: students[i]._id },
        { $setOnInsert: { status: statuses[(i + offset) % statuses.length] } },
        { upsert: true, returnDocument: "after" }
      );
    }
  }

  await SyncState.findOneAndUpdate(
    { key: "global" },
    { $setOnInsert: { key: "global", running: false } },
    { upsert: true, returnDocument: "after" }
  );

  // Admin credential: seed the scrypt hash when ADMIN_PASSWORD is provided.
  // Fresh deployments need this before anyone can log in; rotate later with
  // scripts/set-admin-password.mjs. Skipped (with warning) when unset.
  if (process.env.ADMIN_PASSWORD) {
    await AdminCredential.findOneAndUpdate(
      { key: "admin" },
      { $set: { passwordHash: hashPassword(process.env.ADMIN_PASSWORD) } },
      { upsert: true, returnDocument: "after" }
    );
    console.log("Admin credential seeded.");
  } else {
    console.warn(
      "ADMIN_PASSWORD not set — skipping admin credential seed. " +
        "Run scripts/set-admin-password.mjs before first login."
    );
  }

  console.log(
    `Seed complete: ${students.length} students, ${problems.length} problems, 1 assignment, 3 sessions.`
  );
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
