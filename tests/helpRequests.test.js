import { describe, expect, it } from "vitest";
import {
  filterOptionsByQuery,
  getHelpButtonState,
  getOpenRequestedProblems,
  getUnsolvedProblems,
} from "../lib/helpButton.js";
import {
  helpRequestCreateSchema,
  helpRequestUpdateSchema,
} from "../lib/schemas.js";

const VALID_ID = "507f1f77bcf86cd799439011";

describe("getHelpButtonState", () => {
  it("hides the button for problems already solved by me, even with an open request", () => {
    expect(
      getHelpButtonState({ hasIdentity: true, solvedByMe: true, requestStatus: "open" })
    ).toBe("hidden");
    expect(
      getHelpButtonState({ hasIdentity: false, solvedByMe: true, requestStatus: null })
    ).toBe("hidden");
  });

  it("prompts to select a name when no identity is chosen", () => {
    expect(
      getHelpButtonState({ hasIdentity: false, solvedByMe: false, requestStatus: null })
    ).toBe("prompt-identity");
  });

  it("offers withdraw for an open request", () => {
    expect(
      getHelpButtonState({ hasIdentity: true, solvedByMe: false, requestStatus: "open" })
    ).toBe("withdraw");
  });

  it("offers a new request when there is none or the last one was resolved", () => {
    expect(
      getHelpButtonState({ hasIdentity: true, solvedByMe: false, requestStatus: null })
    ).toBe("request");
    expect(
      getHelpButtonState({ hasIdentity: true, solvedByMe: false, requestStatus: "resolved" })
    ).toBe("request");
  });
});

describe("getUnsolvedProblems / getOpenRequestedProblems", () => {
  const problems = [{ _id: "p1" }, { _id: "p2" }, { _id: "p3" }];
  const solvedStudentIdsByProblem = {
    p1: ["s1"],
    p2: ["s2"],
    p3: [],
  };
  const helpMap = {
    s1: { p2: "open", p3: "resolved" },
    s2: { p1: "open" },
  };

  it("lists only problems not solved by the chosen student", () => {
    expect(
      getUnsolvedProblems(problems, solvedStudentIdsByProblem, "s1").map((p) => p._id)
    ).toEqual(["p2", "p3"]);
    expect(
      getUnsolvedProblems(problems, solvedStudentIdsByProblem, "s2").map((p) => p._id)
    ).toEqual(["p1", "p3"]);
    expect(getUnsolvedProblems(problems, solvedStudentIdsByProblem, null)).toEqual([]);
  });

  it("lists only problems with an open request from the chosen student", () => {
    expect(
      getOpenRequestedProblems(problems, helpMap, "s1").map((p) => p._id)
    ).toEqual(["p2"]);
    expect(
      getOpenRequestedProblems(problems, helpMap, "s2").map((p) => p._id)
    ).toEqual(["p1"]);
    expect(getOpenRequestedProblems(problems, helpMap, "s3")).toEqual([]);
    expect(getOpenRequestedProblems(problems, helpMap, null)).toEqual([]);
  });
});

describe("filterOptionsByQuery", () => {
  const options = [
    { value: "s1", label: "Alice Test", searchText: "alice test" },
    { value: "s2", label: "Bob Test", searchText: "bob test" },
    { value: "p1", label: "Two Sum", searchText: "two-sum leetcode two sum" },
  ];

  it("returns all options for an empty query", () => {
    expect(filterOptionsByQuery(options, "")).toEqual(options);
    expect(filterOptionsByQuery(options, "   ")).toEqual(options);
  });

  it("matches case-insensitively against searchText", () => {
    expect(filterOptionsByQuery(options, "ALICE").map((o) => o.value)).toEqual(["s1"]);
    expect(filterOptionsByQuery(options, "two-sum").map((o) => o.value)).toEqual(["p1"]);
    expect(filterOptionsByQuery(options, "test").map((o) => o.value)).toEqual(["s1", "s2"]);
    expect(filterOptionsByQuery(options, "zzz")).toEqual([]);
  });
});

describe("help request schemas", () => {
  it("helpRequestCreateSchema accepts a valid problemId and rejects bad ids / extra reliance on studentId", () => {
    expect(helpRequestCreateSchema.safeParse({ problemId: VALID_ID }).success).toBe(true);
    expect(helpRequestCreateSchema.safeParse({ problemId: "nope" }).success).toBe(false);
    expect(helpRequestCreateSchema.safeParse({}).success).toBe(false);
  });

  it("helpRequestUpdateSchema only allows resolved/open", () => {
    expect(helpRequestUpdateSchema.safeParse({ status: "resolved" }).success).toBe(true);
    expect(helpRequestUpdateSchema.safeParse({ status: "open" }).success).toBe(true);
    expect(helpRequestUpdateSchema.safeParse({ status: "cancelled" }).success).toBe(false);
  });
});
