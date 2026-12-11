/**
 * Pure helper: decides what the per-problem help button on /problems renders.
 * Kept in lib (no server imports) so the client HelpButton can import it.
 *
 * @param {{ hasIdentity: boolean, solvedByMe: boolean, requestStatus?: string | null }} args
 * @returns {"hidden" | "prompt-identity" | "request" | "withdraw"}
 */
export function getHelpButtonState({ hasIdentity, solvedByMe, requestStatus }) {
  if (solvedByMe) return "hidden";
  if (!hasIdentity) return "prompt-identity";
  if (requestStatus === "open") return "withdraw";
  return "request";
}

/**
 * Problems (in order) not solved by the given student.
 * @param {Array<{ _id: string }>} problems
 * @param {Record<string, string[]>} solvedStudentIdsByProblem
 * @param {string | null | undefined} studentId
 */
export function getUnsolvedProblems(problems, solvedStudentIdsByProblem, studentId) {
  if (!studentId) return [];
  const sid = String(studentId);
  return (problems || []).filter((p) => {
    const solvers = (solvedStudentIdsByProblem?.[String(p._id)] || []).map(String);
    return !solvers.includes(sid);
  });
}

/**
 * Problems (in order) that already have an open help request from the student.
 * @param {Array<{ _id: string }>} problems
 * @param {Record<string, Record<string, string>>} helpMap
 * @param {string | null | undefined} studentId
 */
export function getOpenRequestedProblems(problems, helpMap, studentId) {
  if (!studentId) return [];
  const mine = helpMap?.[String(studentId)] || {};
  return (problems || []).filter((p) => mine[String(p._id)] === "open");
}

/**
 * Filters searchable-select options by a case-insensitive query matched
 * against each option's `searchText` (falling back to `label`).
 * @param {Array<{ value: string, label: string, searchText?: string }>} options
 * @param {string} query
 */
export function filterOptionsByQuery(options, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return options || [];
  return (options || []).filter((o) =>
    String(o.searchText || o.label || "").toLowerCase().includes(q)
  );
}
