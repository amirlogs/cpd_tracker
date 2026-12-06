import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  connectDB: vi.fn(),
}));
vi.mock("@/lib/env", () => ({
  env: { BOOTCAMP_TZ: "UTC" },
}));

import {
  computeStandings,
  indexToLetter,
  pickDefaultAssignment,
} from "../services/standings.js";

describe("indexToLetter", () => {
  it("maps 0-based indices to spreadsheet letters", () => {
    expect(indexToLetter(0)).toBe("A");
    expect(indexToLetter(1)).toBe("B");
    expect(indexToLetter(25)).toBe("Z");
    expect(indexToLetter(26)).toBe("AA");
  });
});

describe("pickDefaultAssignment", () => {
  it("picks the nearest upcoming deadline, otherwise newest by createdAt", () => {
    const now = new Date("2026-11-10T00:00:00Z");
    const past = {
      _id: "a1",
      title: "Week 1",
      deadline: "2026-11-05T00:00:00Z",
      createdAt: "2026-11-01T00:00:00Z",
    };
    const far = {
      _id: "a3",
      title: "Week 3",
      deadline: "2026-11-25T00:00:00Z",
      createdAt: "2026-11-08T00:00:00Z",
    };
    const near = {
      _id: "a2",
      title: "Week 2",
      deadline: "2026-11-15T00:00:00Z",
      createdAt: "2026-11-05T00:00:00Z",
    };

    expect(pickDefaultAssignment([past, far, near], now)._id).toBe("a2");
    expect(pickDefaultAssignment([past], now)._id).toBe("a1");
  });
});

describe("computeStandings", () => {
  const students = [
    { _id: "s1", name: "Alice", cfHandle: "alice_cf", lcUsername: "" },
    { _id: "s2", name: "Bob", cfHandle: "bob_cf", lcUsername: "" },
    { _id: "s3", name: "Charlie", cfHandle: "charlie_cf", lcUsername: "" },
  ];

  const problems = [
    { _id: "p1", platform: "codeforces", problemId: "1800A", title: "Cat", url: "https://cf.com/1" },
    { _id: "p2", platform: "leetcode", problemId: "two-sum", title: "Two Sum", url: "https://lc.com/2" },
    { _id: "p3", platform: "codeforces", problemId: "580C", title: "Kefa", url: "https://cf.com/3" },
  ];

  const assignments = [
    {
      _id: "a1",
      title: "Week 1",
      problemIds: ["p2", "p1", "p3"], // ordered B=p1, A=p2, C=p3
      deadline: "2026-11-10T23:59:59Z",
      createdAt: "2026-11-03T00:00:00Z",
    },
  ];

  const attendancePctMap = new Map([
    ["s1", 100],
    ["s2", 85],
  ]);

  it("ranks by solved count desc, tie-breaks by earlier lastSolvedAt, marks late solves, and respects manual unsolved", () => {
    const solves = [
      // Alice solves p2 and p1 (p1 is late, still counts as solved)
      { studentId: "s1", problemId: "p2", solvedAt: "2026-11-08T10:00:00Z", source: "auto", manualState: null },
      { studentId: "s1", problemId: "p1", solvedAt: "2026-11-12T10:00:00Z", source: "auto", manualState: null },
      // Bob solves p2 and p1 earlier than Alice -> Bob ranks #1
      { studentId: "s2", problemId: "p2", solvedAt: "2026-11-08T09:00:00Z", source: "auto", manualState: null },
      { studentId: "s2", problemId: "p1", solvedAt: "2026-11-09T09:00:00Z", source: "auto", manualState: null },
      // Charlie has a manual "unsolved" override on p2
      { studentId: "s3", problemId: "p2", solvedAt: null, source: "manual", manualState: "unsolved" },
    ];

    const res = computeStandings({
      scope: "assignment",
      meStudentId: "s1",
      students,
      problems,
      assignments,
      solves,
      attendancePctMap,
      now: new Date("2026-11-09T00:00:00Z"),
    });

    expect(res.problems.map((p) => `${p.letter}:${p._id}`)).toEqual([
      "A:p2",
      "B:p1",
      "C:p3",
    ]);

    expect(res.rows.map((r) => `${r.rank}:${r.name}:${r.solvedCount}`)).toEqual([
      "1:Bob:2",
      "2:Alice:2",
      "3:Charlie:0",
    ]);

    expect(res.rows[1].cells.p1.status).toBe("late");
    expect(res.rows[2].cells.p2).toEqual({
      status: "unsolved",
      manual: true,
      solvedAt: null,
    });

    expect(res.you).toEqual({
      studentId: "s1",
      name: "Alice",
      rank: 2,
      totalStudents: 3,
      solvedCount: 2,
      totalProblems: 3,
      attendancePct: 100,
      nextToSolve: [
        {
          _id: "p3",
          letter: "C",
          title: "Kefa",
          platform: "codeforces",
          url: "https://cf.com/3",
        },
      ],
      moreUnsolvedCount: 0,
      hasAssignmentProblems: true,
    });
  });

  it("filters solves to Mon-Sun in BOOTCAMP_TZ for week scope", () => {
    const solves = [
      { studentId: "s1", problemId: "p1", solvedAt: "2026-11-01T12:00:00Z", source: "auto", manualState: null }, // prev week
      { studentId: "s2", problemId: "p1", solvedAt: "2026-11-04T12:00:00Z", source: "auto", manualState: null }, // Wed Nov 4
    ];

    const res = computeStandings({
      scope: "week",
      students,
      problems,
      assignments,
      solves,
      attendancePctMap,
      timeZone: "UTC",
      now: new Date("2026-11-05T12:00:00Z"), // Thu Nov 5 (week: Mon Nov 2 - Sun Nov 8)
    });

    expect(res.problems).toEqual([]);
    expect(res.rows[0].name).toBe("Bob");
    expect(res.rows[0].solvedCount).toBe(1);
    expect(res.rows[1].solvedCount).toBe(0);
  });
});
