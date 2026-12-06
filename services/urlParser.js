/**
 * Converts a LeetCode slug like "two-sum-ii" into a readable fallback title.
 * @param {string} slug
 * @returns {string}
 */
function slugToTitle(slug) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Parses and normalizes a single Codeforces or LeetCode problem URL.
 * Supports:
 * - codeforces.com/contest/<id>/problem/<index>
 * - codeforces.com/problemset/problem/<id>/<index>
 * - codeforces.com/gym/<id>/problem/<index>
 * - leetcode.com/problems/<slug>[/...]
 *
 * @param {string} rawInput
 * @returns {{ ok: true, platform: "codeforces" | "leetcode", problemId: string, url: string, title: string } | { ok: false, error: string }}
 */
export function parseProblemUrl(rawInput) {
  const trimmed = String(rawInput || "").trim();
  if (!trimmed) {
    return { ok: false, error: "Empty URL" };
  }

  let withProtocol = trimmed;
  if (!/^https?:\/\//i.test(withProtocol)) {
    withProtocol = `https://${withProtocol}`;
  }

  let parsed;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return { ok: false, error: "Invalid URL format" };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const path = parsed.pathname.replace(/\/+$/, "");

  if (host === "codeforces.com") {
    const contestMatch = path.match(/^\/contest\/(\d+)\/problem\/([A-Za-z0-9]+)$/i);
    if (contestMatch) {
      const contestId = contestMatch[1];
      const index = contestMatch[2].toUpperCase();
      const problemId = `${contestId}${index}`;
      return {
        ok: true,
        platform: "codeforces",
        problemId,
        url: `https://codeforces.com/contest/${contestId}/problem/${index}`,
        title: `CF ${problemId}`,
      };
    }

    const problemsetMatch = path.match(
      /^\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)$/i
    );
    if (problemsetMatch) {
      const contestId = problemsetMatch[1];
      const index = problemsetMatch[2].toUpperCase();
      const problemId = `${contestId}${index}`;
      return {
        ok: true,
        platform: "codeforces",
        problemId,
        url: `https://codeforces.com/problemset/problem/${contestId}/${index}`,
        title: `CF ${problemId}`,
      };
    }

    const gymMatch = path.match(/^\/gym\/(\d+)\/problem\/([A-Za-z0-9]+)$/i);
    if (gymMatch) {
      const contestId = gymMatch[1];
      const index = gymMatch[2].toUpperCase();
      const problemId = `${contestId}${index}`;
      return {
        ok: true,
        platform: "codeforces",
        problemId,
        url: `https://codeforces.com/gym/${contestId}/problem/${index}`,
        title: `CF ${problemId}`,
      };
    }

    return {
      ok: false,
      error:
        "Unsupported Codeforces URL. Expected /contest/X/problem/Y, /problemset/problem/X/Y, or /gym/X/problem/Y",
    };
  }

  if (host === "leetcode.com") {
    const lcMatch = path.match(/^\/problems\/([a-z0-9-]+)(?:\/.*)?$/i);
    if (lcMatch) {
      const slug = lcMatch[1].toLowerCase();
      return {
        ok: true,
        platform: "leetcode",
        problemId: slug,
        url: `https://leetcode.com/problems/${slug}/`,
        title: slugToTitle(slug),
      };
    }

    return {
      ok: false,
      error: "Unsupported LeetCode URL. Expected leetcode.com/problems/<slug>/",
    };
  }

  return {
    ok: false,
    error: `Unsupported host "${host}". Only codeforces.com and leetcode.com are supported`,
  };
}

/**
 * Parses multiline text of problem URLs, normalizing, deduping, and collecting per-line errors.
 * Blank lines are ignored.
 *
 * @param {string} text
 * @returns {{
 *   items: Array<{ platform: "codeforces" | "leetcode", problemId: string, url: string, title: string }>,
 *   errors: Array<{ line: number, input: string, error: string }>,
 *   duplicateCount: number
 * }}
 */
export function parseProblemUrls(text) {
  const lines = String(text || "").split(/\r?\n/);
  const seen = new Set();
  const items = [];
  const errors = [];
  let duplicateCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const raw = lines[i].trim();
    if (!raw) continue;

    const result = parseProblemUrl(raw);
    if (!result.ok) {
      errors.push({ line: lineNum, input: raw, error: result.error });
      continue;
    }

    const key = `${result.platform}:${result.problemId}`;
    if (seen.has(key)) {
      duplicateCount += 1;
      continue;
    }

    seen.add(key);
    items.push({
      platform: result.platform,
      problemId: result.problemId,
      url: result.url,
      title: result.title,
    });
  }

  return { items, errors, duplicateCount };
}
