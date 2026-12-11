import { describe, expect, it, vi } from "vitest";
import {
  buildCFProblemInfoMap,
  enrichProblems,
} from "../services/problemInfo.js";
import { normalizeLCProblemInfo } from "../services/leetcode.js";

describe("buildCFProblemInfoMap", () => {
  it("keys by contestId+uppercased index and normalizes fields", () => {
    const map = buildCFProblemInfoMap([
      { contestId: 1800, index: "a", name: "Alpha", rating: 800, tags: ["math"] },
      { contestId: 1800, index: "B", name: "Beta" },
      { index: "C", name: "No contest" },
      { contestId: 1801, name: "No index" },
      { contestId: 1802, index: "A" },
      null,
    ]);
    expect(map.size).toBe(2);
    expect(map.get("1800A")).toEqual({
      title: "Alpha",
      rating: 800,
      tags: ["math"],
    });
    expect(map.get("1800B")).toEqual({ title: "Beta", rating: null, tags: [] });
  });

  it("handles non-array input", () => {
    expect(buildCFProblemInfoMap(null).size).toBe(0);
    expect(buildCFProblemInfoMap(undefined).size).toBe(0);
  });
});

describe("normalizeLCProblemInfo", () => {
  it("extracts title, difficulty and tag names", () => {
    expect(
      normalizeLCProblemInfo({
        question: {
          title: "Two Sum",
          difficulty: "Easy",
          topicTags: [{ slug: "array", name: "Array" }, { slug: "hash-table" }],
        },
      })
    ).toEqual({ title: "Two Sum", difficulty: "Easy", tags: ["Array", "hash-table"] });
  });

  it("returns null when title missing", () => {
    expect(normalizeLCProblemInfo({ question: null })).toBeNull();
    expect(normalizeLCProblemInfo(null)).toBeNull();
    expect(normalizeLCProblemInfo({ matchedUser: null })).toBeNull();
  });
});

describe("enrichProblems", () => {
  const cfItem = {
    platform: "codeforces",
    problemId: "1800A",
    title: "CF 1800A",
    url: "https://codeforces.com/contest/1800/problem/A",
  };
  const lcItem = {
    platform: "leetcode",
    problemId: "two-sum",
    title: "Two Sum",
    url: "https://leetcode.com/problems/two-sum/",
  };

  it("applies CF info from the map and marks infoFetched", async () => {
    const out = await enrichProblems([cfItem], {
      fetchCFProblemInfoMap: async () =>
        new Map([["1800A", { title: "Alpha", rating: 800, tags: ["math"] }]]),
      fetchLCProblemInfo: vi.fn(),
    });
    expect(out[0]).toMatchObject({
      title: "Alpha",
      rating: 800,
      tags: ["math"],
      infoFetched: true,
    });
  });

  it("keeps fallback title when CF fetch throws", async () => {
    const out = await enrichProblems([cfItem], {
      fetchCFProblemInfoMap: async () => {
        throw new Error("network down");
      },
      fetchLCProblemInfo: vi.fn(),
    });
    expect(out[0]).toMatchObject({
      title: "CF 1800A",
      rating: null,
      tags: [],
      infoFetched: false,
    });
  });

  it("applies LC info and keeps fallback on null", async () => {
    const ok = await enrichProblems([lcItem], {
      fetchCFProblemInfoMap: vi.fn(async () => new Map()),
      fetchLCProblemInfo: async () => ({
        title: "Two Sum",
        difficulty: "Easy",
        tags: ["Array"],
      }),
    });
    expect(ok[0]).toMatchObject({
      difficulty: "Easy",
      tags: ["Array"],
      infoFetched: true,
    });

    const miss = await enrichProblems([lcItem], {
      fetchLCProblemInfo: async () => null,
    });
    expect(miss[0]).toMatchObject({
      title: "Two Sum",
      difficulty: null,
      infoFetched: false,
    });
  });

  it("does not call CF fetcher when no CF items present", async () => {
    const cfFetcher = vi.fn(async () => new Map());
    await enrichProblems([lcItem], {
      fetchCFProblemInfoMap: cfFetcher,
      fetchLCProblemInfo: async () => null,
    });
    expect(cfFetcher).not.toHaveBeenCalled();
  });
});
