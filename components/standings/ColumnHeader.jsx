/**
 * Problem column header in StandingsTable: letter in mono + "CF"/"LC" muted below,
 * linking to the problem URL with full title in tooltip.
 * @param {{ problem: { letter: string, platform: "codeforces" | "leetcode", title: string, url: string } }} props
 */
export function ColumnHeader({ problem }) {
  const tag = problem.platform === "codeforces" ? "CF" : "LC";
  return (
    <a
      href={problem.url}
      target="_blank"
      rel="noopener noreferrer"
      title={problem.title}
      className="inline-flex flex-col items-center justify-center w-7 py-0.5 rounded-[6px] hover:bg-tint transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
    >
      <span className="font-mono text-[12px] font-medium text-ink leading-[14px]">
        {problem.letter}
      </span>
      <span className="font-mono text-[10px] text-muted-text leading-[12px]">
        {tag}
      </span>
    </a>
  );
}
