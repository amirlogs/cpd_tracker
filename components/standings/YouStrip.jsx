import { IdentityPicker } from "@/components/shell/IdentityPicker";

/**
 * Personal summary strip for the chosen student ("You"), or an inline prompt
 * to pick a name when nobody is selected.
 */
export function YouStrip({ you, students = [], selectedStudentId = null }) {
  if (!you) {
    return (
      <div className="rounded-[10px] border border-hairline bg-surface px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[13px] text-ink">
          <span
            className="w-2 h-2 rounded-full bg-you-dot shrink-0"
            aria-hidden="true"
          />
          <span>Pick your name to see your rank</span>
        </div>
        <IdentityPicker
          students={students}
          selectedStudentId={selectedStudentId}
        />
      </div>
    );
  }

  return (
    <div className="relative rounded-[10px] border border-hairline bg-surface overflow-hidden">
      <span className="inline-block bg-you-dot text-ink text-[11px] font-medium px-2 py-0.5 rounded-br-[6px]">
        You · {you.name}
      </span>

      <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-hairline border-t border-hairline">
        <div className="px-4 py-3 flex flex-col gap-0.5">
          <span className="text-[11px] text-muted-text">Rank</span>
          <span className="font-mono text-[20px] leading-[26px] font-medium text-ink tabular-nums">
            {you.rank} / {you.totalStudents}
          </span>
        </div>

        <div className="px-4 py-3 flex flex-col gap-0.5">
          <span className="text-[11px] text-muted-text">Solved</span>
          <span className="font-mono text-[20px] leading-[26px] font-medium text-ink tabular-nums">
            {you.solvedCount} / {you.totalProblems}
          </span>
        </div>

        <div className="px-4 py-3 flex flex-col gap-0.5">
          <span className="text-[11px] text-muted-text">Attendance</span>
          <span className="font-mono text-[20px] leading-[26px] font-medium text-ink tabular-nums">
            {you.attendancePct !== null ? `${you.attendancePct}%` : "—"}
          </span>
        </div>

        <div className="px-4 py-3 flex flex-col gap-1">
          <span className="text-[11px] text-muted-text">Next to solve</span>
          {you.nextToSolve.length === 0 ? (
            <span className="text-[13px] text-solved font-medium">
              {you.hasAssignmentProblems ? "All solved" : "No problems"}
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {you.nextToSolve.map((p) => (
                <a
                  key={p._id}
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={p.title}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] border border-hairline bg-paper hover:bg-tint text-[12px] text-ink transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                >
                  <span className="font-mono font-medium">{p.letter}</span>
                  <span className="text-muted-text">
                    {p.platform === "codeforces" ? "Codeforces" : "LeetCode"}
                  </span>
                </a>
              ))}
              {you.moreUnsolvedCount > 0 ? (
                <span className="text-[12px] text-muted-text font-mono">
                  +{you.moreUnsolvedCount}
                </span>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
