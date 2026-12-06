const CF_API_BASE = "https://codeforces.com/api";
const CF_TIMEOUT_MS = 15000;

/**
 * Fetches JSON from the Codeforces API with a timeout and status check.
 * @param {string} url
 * @returns {Promise<any>}
 */
async function fetchCF(url) {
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
