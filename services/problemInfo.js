import { CF_API_BASE, fetchCF } from "@/services/codeforces";
import { fetchLCProblemInfo } from "@/services/leetcode";

const CF_CACHE_TTL_MS = 10 * 60 * 1000;

/** @type {{ expiresAt: number, map: Map<string, {title: string, rating: number|null, tags: string[]}> } | null} */
let cfCache = null;

/**
 * Builds a map of normalized CF problemId ("1800A") -> info from a
 * `problemset.problems` result array. Entries missing contestId/index/name
 * are skipped. Pure helper for tests.
 *
 * @param {any[]} problems
 * @returns {Map<string, { title: string, rating: number | null, tags: string[] }>}
 */
export function buildCFProblemInfoMap(problems) {
  const map = new Map();
  for (const p of Array.isArray(problems) ? problems : []) {
    if (p?.contestId == null || !p.index || !p.name) continue;
    const key = `${p.contestId}${String(p.index).toUpperCase()}`;
    map.set(key, {
      title: String(p.name),
      rating: typeof p.rating === "number" ? p.rating : null,
      tags: Array.isArray(p.tags) ? p.tags.filter(Boolean).map(String) : [],
    });
  }
  return map;
}

/**
 * Fetches the full CF problemset once (cached 10 min in-process).
 * Returns an empty Map on any failure so enrichment falls back gracefully.
 */
export async function fetchCFProblemInfoMap() {
  if (cfCache && cfCache.expiresAt > Date.now()) return cfCache.map;
  try {
    const result = await fetchCF(`${CF_API_BASE}/problemset.problems`);
    const map = buildCFProblemInfoMap(result?.problems);
    if (map.size > 0) {
      cfCache = { expiresAt: Date.now() + CF_CACHE_TTL_MS, map };
    }
    return map;
  } catch {
    return new Map();
  }
}

/**
 * Enriches parsed problem items with real titles/metadata.
 * CF: one batched problemset fetch. LC: one sequential fetch per problem.
 * On any miss the item's existing title/rating/difficulty/tags are kept.
 * Each result gains `infoFetched` (true when live info was applied).
 *
 * @param {Array<any>} items
 * @param {{ fetchCFProblemInfoMap?: Function, fetchLCProblemInfo?: Function }} [deps]
 * @returns {Promise<Array<any>>}
 */
export async function enrichProblems(items, deps = {}) {
  const cfMapFetcher = deps.fetchCFProblemInfoMap || fetchCFProblemInfoMap;
  const lcFetcher = deps.fetchLCProblemInfo || fetchLCProblemInfo;

  const list = Array.isArray(items) ? items : [];
  let cfMap = new Map();
  if (list.some((i) => i.platform === "codeforces")) {
    try {
      cfMap = (await cfMapFetcher()) || new Map();
    } catch {
      cfMap = new Map();
    }
  }

  const results = [];
  for (const item of list) {
    const base = {
      ...item,
      rating: item.rating ?? null,
      difficulty: item.difficulty ?? null,
      tags: Array.isArray(item.tags) ? item.tags : [],
      infoFetched: false,
    };

    if (item.platform === "codeforces") {
      const info = cfMap.get(item.problemId);
      if (info) {
        if (info.title) base.title = info.title;
        base.rating = info.rating ?? null;
        base.tags = Array.isArray(info.tags) ? info.tags : [];
        base.infoFetched = true;
      }
    } else if (item.platform === "leetcode") {
      let info = null;
      try {
        info = await lcFetcher(item.problemId);
      } catch {
        info = null;
      }
      if (info) {
        if (info.title) base.title = info.title;
        base.difficulty = info.difficulty ?? null;
        base.tags = Array.isArray(info.tags) ? info.tags : [];
        base.infoFetched = true;
      }
    }

    results.push(base);
  }
  return results;
}
