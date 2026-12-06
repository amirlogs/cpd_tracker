import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  connectDB: vi.fn(),
}));

import { computeSolvesToInsert } from "../services/sync.js";

describe("computeSolvesToInsert", () => {
  const problems = [
    { _id: "p1", platform: "codeforces", problemId: "1800A" },
    { _id: "p2", platform: "codeforces", problemId: "580C" },
    { _id: "p3", platform: "leetcode", problemId: "two-sum" },
    { _id: "p4", platform: "leetcode", problemId: "course-schedule" },
  ];

  it("inserts only tracked problems that are solved and not yet recorded", () => {
    const cfSolvedMap = new Map([
      ["1800A", new Date("2026-11-01T10:00:00Z")],
      ["9999Z", new Date("2026-11-01T11:00:00Z")], // untracked problem
    ]);
    const lcSolvedMap = new Map([
      ["two-sum", new Date("2026-11-02T12:00:00Z")],
    ]);

    const res = computeSolvesToInsert({
      problems,
      existingSolves: [],
      cfSolvedMap,
      lcSolvedMap,
    });

    expect(res).toEqual([
      {
        problemId: "p1",
        solvedAt: new Date("2026-11-01T10:00:00Z"),
        source: "auto",
        manualState: null,
      },
      {
        problemId: "p3",
        solvedAt: new Date("2026-11-02T12:00:00Z"),
        source: "auto",
        manualState: null,
      },
    ]);
  });

  it("never overwrites manual 'solved' or existing 'auto' solves", () => {
    const res = computeSolvesToInsert({
      problems,
      existingSolves: [
        { problemId: "p1", source: "manual", manualState: "solved" },
        { problemId: "p3", source: "auto", manualState: null },
      ],
      cfSolvedMap: new Map([["1800A", new Date("2026-11-01T10:00:00Z")]]),
      lcSolvedMap: new Map([["two-sum", new Date("2026-11-02T12:00:00Z")]]),
    });

    expect(res).toEqual([]);
  });

  it("blocks auto sync from re-adding a solve when manual 'unsolved' override exists", () => {
    const res = computeSolvesToInsert({
      problems,
      existingSolves: [
        { problemId: "p1", source: "manual", manualState: "unsolved" },
        { problemId: "p3", source: "manual", manualState: "unsolved" },
      ],
      cfSolvedMap: new Map([
        ["1800A", new Date("2026-11-01T10:00:00Z")],
        ["580C", new Date("2026-11-01T12:00:00Z")],
      ]),
      lcSolvedMap: new Map([["two-sum", new Date("2026-11-02T12:00:00Z")]]),
    });

    expect(res).toEqual([
      {
        problemId: "p2",
        solvedAt: new Date("2026-11-01T12:00:00Z"),
        source: "auto",
        manualState: null,
      },
    ]);
  });
});
