const LC_GRAPHQL_URL = "https://leetcode.com/graphql";
const LC_TIMEOUT_MS = 10000;

/**
 * Executes a GraphQL request against LeetCode with a 10s timeout.
 * @param {string} query
 * @param {Record<string, any>} variables
 * @returns {Promise<any>}
 */
async function fetchLCGraphQL(query, variables) {
  const res = await fetch(LC_GRAPHQL_URL, {
    method: "POST",
    signal: AbortSignal.timeout(LC_TIMEOUT_MS),
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Referer: "https://leetcode.com",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    throw new Error(`LeetCode API HTTP ${res.status}`);
  }

  let payload;
  try {
    payload = await res.json();
  } catch {
    throw new Error("LeetCode API returned invalid JSON");
  }

  if (payload?.errors?.length) {
    throw new Error(payload.errors[0].message || "LeetCode GraphQL error");
  }

  return payload?.data;
}

/**
 * Validates that a LeetCode username exists.
 * @param {string} username
 * @returns {Promise<{ valid: boolean, username?: string, error?: string }>}
 */
export async function validateLC(username) {
  const trimmed = String(username || "").trim();
  if (!trimmed) {
    return { valid: false, error: "LeetCode username is empty" };
  }

  const query = `
    query userPublicProfile($username: String!) {
      matchedUser(username: $username) {
        username
      }
    }
  `;

  try {
    const data = await fetchLCGraphQL(query, { username: trimmed });
    if (!data?.matchedUser?.username) {
      return { valid: false, error: "LeetCode user not found" };
    }
    return { valid: true, username: data.matchedUser.username };
  } catch (err) {
    return {
      valid: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to validate LeetCode username",
    };
  }
}

/**
 * Fetches up to 20 recent accepted submissions for a LeetCode username.
 * Returns a Map of titleSlug -> earliest solved Date among the returned list.
 * Throws on network/API failure so callers can record syncError on the student.
 * @param {string} username
 * @returns {Promise<Map<string, Date>>}
 */
export async function getSolvedLC(username) {
  const trimmed = String(username || "").trim();
  if (!trimmed) {
    return new Map();
  }

  const query = `
    query recentAcSubmissions($username: String!, $limit: Int!) {
      recentAcSubmissionList(username: $username, limit: $limit) {
        titleSlug
        timestamp
      }
    }
  `;

  const data = await fetchLCGraphQL(query, { username: trimmed, limit: 20 });
  const list = data?.recentAcSubmissionList;

  if (!Array.isArray(list)) {
    throw new Error("LeetCode recentAcSubmissionList unavailable");
  }

  /** @type {Map<string, Date>} */
  const solvedMap = new Map();

  for (const item of list) {
    if (!item?.titleSlug || !item?.timestamp) continue;
    const slug = String(item.titleSlug).trim();
    const ms = Number(item.timestamp) * 1000;
    if (!Number.isFinite(ms)) continue;

    const solvedAt = new Date(ms);
    const existing = solvedMap.get(slug);
    if (!existing || solvedAt < existing) {
      solvedMap.set(slug, solvedAt);
    }
  }

  return solvedMap;
}
