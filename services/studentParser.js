import { studentCreateSchema } from "@/lib/schemas";

export const MAX_BULK_STUDENT_ROWS = 500;

/**
 * Parses pasted bulk-student text: one student per line as
 * `Name, cfHandle, lcUsername` (comma- or tab-separated, handles optional).
 * Blank lines and a leading header row are skipped.
 *
 * @param {string} text
 * @returns {{ rows: Array<{ line: number, name: string, cfHandle: string, lcUsername: string, errors: string[] }>, skippedLines: number }}
 */
export function parseStudentLines(text) {
  const rows = [];
  let skippedLines = 0;
  let seenContent = false;

  const lines = String(text || "").split(/\r?\n/);
  lines.forEach((raw, idx) => {
    if (!raw.trim()) {
      skippedLines += 1;
      return;
    }

    const fields = (raw.includes("\t") ? raw.split("\t") : raw.split(",")).map(
      (f) => f.trim()
    );

    if (!seenContent) {
      seenContent = true;
      const joined = fields.join(" ").toLowerCase();
      const looksLikeHeader =
        joined.includes("name") &&
        (joined.includes("cf") || joined.includes("leetcode") || joined.includes("lc"));
      if (looksLikeHeader) {
        skippedLines += 1;
        return;
      }
    }

    const row = {
      line: idx + 1,
      name: fields[0] || "",
      cfHandle: fields[1] || "",
      lcUsername: fields[2] || "",
      errors: [],
    };
    if (fields.length > 3) {
      row.errors.push(
        "Too many fields (expected Name, CF handle, LC username)"
      );
    }
    rows.push(row);
  });

  return { rows, skippedLines };
}

/**
 * Classifies parsed rows as valid / duplicate / invalid.
 * Duplicate = same cfHandle or lcUsername (case-insensitive) as an existing
 * active student or an earlier row that was not itself a duplicate.
 *
 * @param {Array<{ line: number, name: string, cfHandle: string, lcUsername: string, errors?: string[] }>} rows
 * @param {{
 *   existingCf?: Set<string>,
 *   existingLc?: Set<string>,
 *   cfResults?: Map<string, { valid: boolean, error?: string }>,
 *   lcResults?: Map<string, { valid: boolean, error?: string }>,
 *   checkHandles?: boolean,
 * }} ctx lowercased handle sets/maps
 */
export function classifyStudentRows(rows, ctx = {}) {
  const {
    existingCf = new Set(),
    existingLc = new Set(),
    cfResults = new Map(),
    lcResults = new Map(),
    checkHandles = true,
  } = ctx;

  const seenCf = new Set(existingCf);
  const seenLc = new Set(existingLc);

  return rows.map((row) => {
    const errors = [...(row.errors || [])];

    const parsed = studentCreateSchema.safeParse({
      name: row.name,
      cfHandle: row.cfHandle,
      lcUsername: row.lcUsername,
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) errors.push(issue.message);
    }

    const cfLower = String(row.cfHandle || "").trim().toLowerCase();
    const lcLower = String(row.lcUsername || "").trim().toLowerCase();

    let status;
    if (errors.length > 0) {
      status = "invalid";
    } else if (
      (cfLower && seenCf.has(cfLower)) ||
      (lcLower && seenLc.has(lcLower))
    ) {
      status = "duplicate";
      if (cfLower && seenCf.has(cfLower)) {
        errors.push(`Duplicate Codeforces handle "${row.cfHandle}"`);
      }
      if (lcLower && seenLc.has(lcLower)) {
        errors.push(`Duplicate LeetCode username "${row.lcUsername}"`);
      }
    } else {
      if (cfLower) seenCf.add(cfLower);
      if (lcLower) seenLc.add(lcLower);

      if (checkHandles) {
        if (cfLower) {
          const res = cfResults.get(cfLower);
          if (res && !res.valid) {
            errors.push(
              `Invalid Codeforces handle: ${res.error || "not found"}`
            );
          }
        }
        if (lcLower) {
          const res = lcResults.get(lcLower);
          if (res && !res.valid) {
            errors.push(
              `Invalid LeetCode username: ${res.error || "not found"}`
            );
          }
        }
      }
      status = errors.length > 0 ? "invalid" : "valid";
    }

    return { ...row, status, errors, checked: Boolean(checkHandles) };
  });
}
