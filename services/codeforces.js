export const CF_API_BASE = "https://codeforces.com/api";
const CF_TIMEOUT_MS = 15000;

/**
 * Fetches JSON from the Codeforces API with a timeout and status check.
 * @param {string} url
 * @returns {Promise<any>}
 */
export async function fetchCF(url) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(CF_TIMEOUT_MS),
    headers: { Accept: "application/json" },
  });

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error(`Codeforces API returned invalid JSON (HTTP ${res.status})`);
  }

  if (!res.ok || data?.status !== "OK") {
    throw new Error(
      data?.comment || `Codeforces API error (HTTP ${res.status})`
    );
  }

  return data.result;
}

/**
 * Validates that a Codeforces handle exists via `user.info`.
 * @param {string} handle
 * @returns {Promise<{ valid: boolean, handle?: string, error?: string }>}
 */
export async function validateCFHandle(handle) {
  const trimmed = String(handle || "").trim();
  if (!trimmed) {
    return { valid: false, error: "Codeforces handle is empty" };
  }

  try {
    const users = await fetchCF(
      `${CF_API_BASE}/user.info?handles=${encodeURIComponent(trimmed)}`
    );
    if (!Array.isArray(users) || users.length === 0) {
      return { valid: false, error: "Codeforces handle not found" };
    }
    return { valid: true, handle: users[0].handle };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Failed to validate handle",
    };
  }
}

/**
 * Validates many Codeforces handles, batching up to 50 per `user.info` call.
 * CF fails the whole multi-handle request if any handle is missing, so a
 * failed chunk falls back to per-handle checks to pinpoint bad rows.
 *
 * @param {string[]} handles
 * @returns {Promise<Map<string, { valid: boolean, handle?: string, error?: string }>>}
 *   keyed by lowercased handle
 */
export async function validateCFHandles(handles) {
  const results = new Map();
  const unique = [];
  const seen = new Set();
  for (const raw of handles || []) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(trimmed);
  }

  const CHUNK = 50;
  for (let i = 0; i < unique.length; i += CHUNK) {
    const chunk = unique.slice(i, i + CHUNK);
    try {
      const users = await fetchCF(
        `${CF_API_BASE}/user.info?handles=${encodeURIComponent(chunk.join(";"))}`
      );
      const byLower = new Map(
        (Array.isArray(users) ? users : []).map((u) => [
          String(u.handle).toLowerCase(),
          u.handle,
        ])
      );
      for (const handle of chunk) {
        const canonical = byLower.get(handle.toLowerCase());
        results.set(
          handle.toLowerCase(),
          canonical
            ? { valid: true, handle: canonical }
            : { valid: false, error: "Codeforces handle not found" }
        );
      }
    } catch {
      for (const handle of chunk) {
        results.set(handle.toLowerCase(), await validateCFHandle(handle));
      }
    }
  }

  return results;
}

/**
 * Fetches all accepted ("OK") submissions for a Codeforces handle and returns
 * a Map of normalized problemId (e.g. "1800A") to earliest solve Date.
 * @param {string} handle
 * @returns {Promise<Map<string, Date>>}
 */
export async function getSolvedCF(handle) {
  const trimmed = String(handle || "").trim();
  if (!trimmed) {
    return new Map();
  }

  const submissions = await fetchCF(
    `${CF_API_BASE}/user.status?handle=${encodeURIComponent(trimmed)}`
  );

  /** @type {Map<string, Date>} */
  const solvedMap = new Map();

  for (const sub of submissions) {
    if (sub.verdict !== "OK") continue;
    const contestId = sub.problem?.contestId;
    const index = sub.problem?.index;
    if (!contestId || !index) continue;

    const problemId = `${contestId}${index}`;
    const solvedAt = new Date(sub.creationTimeSeconds * 1000);
    const existing = solvedMap.get(problemId);

    if (!existing || solvedAt < existing) {
      solvedMap.set(problemId, solvedAt);
    }
  }

  return solvedMap;
}
