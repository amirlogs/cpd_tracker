import { describe, expect, it } from "vitest";
import {
  classifyStudentRows,
  parseStudentLines,
} from "../services/studentParser.js";

describe("parseStudentLines", () => {
  it("parses comma-separated lines with optional handles", () => {
    const { rows } = parseStudentLines(
      "Alice Test, alice_cf, alice_lc\nBob Test\nCarol, carol_cf"
    );
    expect(rows).toEqual([
      { line: 1, name: "Alice Test", cfHandle: "alice_cf", lcUsername: "alice_lc", errors: [] },
      { line: 2, name: "Bob Test", cfHandle: "", lcUsername: "", errors: [] },
      { line: 3, name: "Carol", cfHandle: "carol_cf", lcUsername: "", errors: [] },
    ]);
  });

  it("parses tab-separated lines (spreadsheet paste)", () => {
    const { rows } = parseStudentLines("Alice Test\talice_cf\talice_lc");
    expect(rows[0]).toMatchObject({
      name: "Alice Test",
      cfHandle: "alice_cf",
      lcUsername: "alice_lc",
    });
  });

  it("skips blank lines and a header row, tracking line numbers", () => {
    const { rows, skippedLines } = parseStudentLines(
      "\nName,CF Handle,LC Username\nAlice, alice_cf\n\nBob, bob_cf"
    );
    expect(rows.map((r) => r.line)).toEqual([3, 5]);
    expect(rows.map((r) => r.name)).toEqual(["Alice", "Bob"]);
    expect(skippedLines).toBe(3);
  });

  it("flags rows with too many fields", () => {
    const { rows } = parseStudentLines("Alice, alice_cf, alice_lc, extra");
    expect(rows[0].errors).toEqual([
      "Too many fields (expected Name, CF handle, LC username)",
    ]);
  });
});

describe("classifyStudentRows", () => {
  const parse = (text) => parseStudentLines(text).rows;

  it("marks well-formed rows valid (name duplicates allowed)", () => {
    const rows = classifyStudentRows(
      parse("Alice, alice_cf\nAlice, bob_cf"),
      { checkHandles: false }
    );
    expect(rows.map((r) => r.status)).toEqual(["valid", "valid"]);
    expect(rows[0].checked).toBe(false);
  });

  it("marks duplicates vs existing active handles, case-insensitively", () => {
    const rows = classifyStudentRows(parse("Alice, ALICE_CF\nBob,,bob_lc_user"), {
      existingCf: new Set(["alice_cf"]),
      existingLc: new Set(["bob_lc_user"]),
      checkHandles: false,
    });
    expect(rows.map((r) => r.status)).toEqual(["duplicate", "duplicate"]);
    expect(rows[0].errors[0]).toContain("ALICE_CF");
  });

  it("marks in-paste repeats duplicate but not same-name rows", () => {
    const rows = classifyStudentRows(
      parse("Alice, alice_cf\nBob, Alice_CF\nAlice, other_cf"),
      { checkHandles: false }
    );
    expect(rows.map((r) => r.status)).toEqual(["valid", "duplicate", "valid"]);
  });

  it("marks blank names invalid", () => {
    const rows = classifyStudentRows(parse(", alice_cf"), { checkHandles: false });
    expect(rows[0].status).toBe("invalid");
    expect(rows[0].errors.length).toBeGreaterThan(0);
  });

  it("applies existence results when checkHandles is on", () => {
    const rows = classifyStudentRows(parse("Alice, alice_cf, ghost_lc\nBob, bob_cf"), {
      checkHandles: true,
      cfResults: new Map([
        ["alice_cf", { valid: true }],
        ["bob_cf", { valid: false, error: "Codeforces handle not found" }],
      ]),
      lcResults: new Map([
        ["ghost_lc", { valid: false, error: "LeetCode user not found" }],
      ]),
    });
    expect(rows[0].status).toBe("invalid");
    expect(rows[0].errors).toContain("Invalid LeetCode username: LeetCode user not found");
    expect(rows[0].checked).toBe(true);
    expect(rows[1].status).toBe("invalid");
    expect(rows[1].errors).toContain("Invalid Codeforces handle: Codeforces handle not found");
  });
});
