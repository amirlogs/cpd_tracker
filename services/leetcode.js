const LC_GRAPHQL_URL = "https://leetcode.com/graphql";
const LC_TIMEOUT_MS = 10000;
const CACHE_TTL_MS = 5 * 60 * 1000;
const RATE_WINDOW_MS = 10 * 1000;
const RATE_MAX_REQUESTS = 20;

/** @type {Map<string, { expiresAt: number, username: string | null, solvedMap: Map<string, Date> }>} */
const lcCache = global.__lcCache || new Map();
global.__lcCache = lcCache;

/** @type {number[]} */
const requestTimestamps = global.__lcRequestTimestamps || [];
global.__lcRequestTimestamps = requestTimestamps;

/**
 * Simple sliding-window rate limiter (~20 req / 10s) for LeetCode requests.
 */
function checkRateLimit() {
  const now = Date.now();
  while (
    requestTimestamps.length > 0 &&
    now - requestTimestamps[0] >= RATE_WINDOW_MS
  ) {
    requestTimestamps.shift();
  }
  if (requestTimestamps.length >= RATE_MAX_REQUESTS) {
    throw new Error("LeetCode rate limit reached; please try again shortly");
  }
  requestTimestamps.push(now);
}

/**
 * Executes a cookie-free GET GraphQL request against LeetCode with a 10s timeout.
 * Using GET avoids CSRF token requirements that block POST on some hosts.
 *
 * @param {string} query
 * @param {Record<string, any>} variables
 * @returns {Promise<any>}
 */
async function fetchLCGraphQL(query, variables) {
  checkRateLimit();

  const params = new URLSearchParams({
    query: query.replace(/\s+/g, " ").trim(),
    variables: JSON.stringify(variables),
  });

  const res = await fetch(`${LC_GRAPHQL_URL}?${params.toString()}`, {
    method: "GET",
    signal: AbortSignal.timeout(LC_TIMEOUT_MS),
    headers: {
      Accept: "application/json",
      "User-Agent":
        "Mozilla/5.0 (compatible; BootcampTracker/1.0; +https://leetcode.com)",
      Referer: "https://leetcode.com/",
    },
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
    const msg = payload.errors[0].message || "LeetCode GraphQL error";
    if (/does not exist/i.test(msg)) {
      return { matchedUser: null, recentAcSubmissionList: [] };
    }
    throw new Error(msg);
  }

  return payload?.data;
}

/**
 * Fetches `matchedUser` + up to 20 recent AC submissions for a username
 * in a single GET request, cached for 5 minutes (case-insensitive username).
 *
 * @param {string} username
 * @returns {Promise<{ exists: boolean, username: string | null, solvedMap: Map<string, Date> }>}
 */
async function fetchRecentLCProfile(username) {
  const trimmed = String(username || "").trim();
  if (!trimmed) {
    return { exists: false, username: null, solvedMap: new Map() };
  }

  const cacheKey = trimmed.toLowerCase();
  const cached = lcCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return {
      exists: cached.username !== null,
      username: cached.username,
      solvedMap: new Map(cached.solvedMap),
    };
  }

  const query = `
    query recentAc($username: String!) {
      matchedUser(username: $username) { username }
      recentAcSubmissionList(username: $username, limit: 20) {
        titleSlug
        timestamp
      }
    }
  `;

  const data = await fetchLCGraphQL(query, { username: trimmed });
  const matched = data?.matchedUser;

  if (!matched?.username) {
    lcCache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      username: null,
      solvedMap: new Map(),
    });
    return { exists: false, username: null, solvedMap: new Map() };
  }

  const list = Array.isArray(data?.recentAcSubmissionList)
    ? data.recentAcSubmissionList
    : [];

  /** @type {Map<string, Date>} */
  const solvedMap = new Map();

  for (const item of list) {
    if (!item?.titleSlug || !item?.timestamp) continue;
    const slug = String(item.titleSlug).trim().toLowerCase();
    const ms = Number(item.timestamp) * 1000;
    if (!Number.isFinite(ms)) continue;

    const solvedAt = new Date(ms);
    const existing = solvedMap.get(slug);
    if (!existing || solvedAt < existing) {
      solvedMap.set(slug, solvedAt);
    }
  }

  lcCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    username: matched.username,
    solvedMap,
  });

  return {
    exists: true,
    username: matched.username,
    solvedMap: new Map(solvedMap),
  };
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

  try {
    const profile = await fetchRecentLCProfile(trimmed);
    if (!profile.exists) {
      return { valid: false, error: "LeetCode user not found" };
    }
    return { valid: true, username: profile.username };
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
 * @param {string} username
 * @returns {Promise<Map<string, Date>>}
 */
export async function getSolvedLC(username) {
  const trimmed = String(username || "").trim();
  if (!trimmed) {
    return new Map();
  }

  const profile = await fetchRecentLCProfile(trimmed);
  if (!profile.exists) {
    throw new Error("LeetCode user not found");
  }
  return profile.solvedMap;
}

/**
 * Checks whether a LeetCode user recently solved a given problem slug.
 * @param {string} user
 * @param {string} slug
 * @returns {Promise<{ user: string, slug: string, exists: boolean, solved: boolean }>}
 */
export async function checkLCSolved(user, slug) {
  const normalizedSlug = String(slug || "").trim().toLowerCase();
  const profile = await fetchRecentLCProfile(user);

  if (!profile.exists) {
    return { user, slug: normalizedSlug, exists: false, solved: false };
  }

  return {
    user: profile.username,
    slug: normalizedSlug,
    exists: true,
    solved: profile.solvedMap.has(normalizedSlug),
  };
}

/**
 * Normalizes a LeetCode `question` GraphQL payload.
 * @param {any} data
 * @returns {{ title: string, difficulty: string | null, tags: string[] } | null}
 */
export function normalizeLCProblemInfo(data) {
  const q = data?.question || data;
  if (!q || !q.title) return null;
  return {
    title: String(q.title),
    difficulty: q.difficulty ? String(q.difficulty) : null,
    tags: (Array.isArray(q.topicTags) ? q.topicTags : [])
      .map((t) => t?.name || t?.slug)
      .filter(Boolean),
  };
}

/**
 * Fetches title/difficulty/tags for a LeetCode problem slug.
 * Returns null on any failure (rate limit, network, not found) so callers
 * can fall back to stored/slug titles.
 *
 * @param {string} slug
 * @returns {Promise<{ title: string, difficulty: string | null, tags: string[] } | null>}
 */
export async function fetchLCProblemInfo(slug) {
  const trimmed = String(slug || "").trim().toLowerCase();
  if (!trimmed) return null;
  try {
    const data = await fetchLCGraphQL(
      "query ($titleSlug: String!) { question(titleSlug: $titleSlug) { title difficulty topicTags { slug name } } }",
      { titleSlug: trimmed }
    );
    return normalizeLCProblemInfo(data);
  } catch {
    return null;
  }
}
