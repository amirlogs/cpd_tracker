import { describe, expect, it } from "vitest";
import { parseProblemUrl, parseProblemUrls } from "../services/urlParser.js";

describe("parseProblemUrl", () => {
  it("parses Codeforces contest URL", () => {
    const res = parseProblemUrl("https://codeforces.com/contest/1800/problem/a");
    expect(res).toEqual({
      ok: true,
      platform: "codeforces",
      problemId: "1800A",
      url: "https://codeforces.com/contest/1800/problem/A",
      title: "CF 1800A",
    });
  });

  it("parses Codeforces problemset URL with query and trailing slash", () => {
    const res = parseProblemUrl(
      "http://www.codeforces.com/problemset/problem/580/c/?locale=en"
    );
    expect(res).toEqual({
      ok: true,
      platform: "codeforces",
      problemId: "580C",
      url: "https://codeforces.com/problemset/problem/580/C",
      title: "CF 580C",
    });
  });

  it("parses Codeforces gym URL with multi-char problem index", () => {
    const res = parseProblemUrl("codeforces.com/gym/102951/problem/A1");
    expect(res).toEqual({
      ok: true,
      platform: "codeforces",
      problemId: "102951A1",
      url: "https://codeforces.com/gym/102951/problem/A1",
      title: "CF 102951A1",
    });
  });

  it("parses LeetCode URL with and without trailing path/query", () => {
    expect(parseProblemUrl("https://leetcode.com/problems/two-sum/")).toEqual({
      ok: true,
      platform: "leetcode",
      problemId: "two-sum",
      url: "https://leetcode.com/problems/two-sum/",
      title: "Two Sum",
    });

    expect(
      parseProblemUrl(
        "https://www.leetcode.com/problems/Course-Schedule/description/?envType=study-plan-v2"
      )
    ).toEqual({
      ok: true,
      platform: "leetcode",
      problemId: "course-schedule",
      url: "https://leetcode.com/problems/course-schedule/",
      title: "Course Schedule",
    });
  });

  it("rejects unknown hosts and malformed paths", () => {
    expect(parseProblemUrl("https://atcoder.jp/contests/abc300/tasks/abc300_a").ok).toBe(false);
    expect(parseProblemUrl("https://codeforces.com/contest/1800").ok).toBe(false);
    expect(parseProblemUrl("https://leetcode.com/explore/featured/").ok).toBe(false);
    expect(parseProblemUrl("not a url").ok).toBe(false);
    expect(parseProblemUrl("   ").ok).toBe(false);
  });
});

describe("parseProblemUrls", () => {
  it("normalizes, dedupes across URL variants, skips blank lines, and reports per-line errors", () => {
    const input = [
      "https://codeforces.com/contest/1800/problem/A",
      "",
      "https://codeforces.com/problemset/problem/1800/a",
      "https://leetcode.com/problems/two-sum/submissions/",
      "https://leetcode.com/problems/two-sum",
      "https://example.com/unknown",
      "https://codeforces.com/profile/tourist",
    ].join("\n");

    const res = parseProblemUrls(input);
    expect(res.items).toHaveLength(2);
    expect(res.items[0].problemId).toBe("1800A");
    expect(res.items[1].problemId).toBe("two-sum");
    expect(res.duplicateCount).toBe(2);
    expect(res.errors).toHaveLength(2);
    expect(res.errors[0].line).toBe(6);
    expect(res.errors[1].line).toBe(7);
  });
});
