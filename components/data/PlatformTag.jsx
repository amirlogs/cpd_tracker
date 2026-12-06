/**
 * Plain muted monospace platform label ("CF" or "LC").
 * @param {{ platform: "codeforces" | "leetcode" }} props
 */
export function PlatformTag({ platform }) {
  const label = platform === "codeforces" ? "CF" : "LC";
  return (
    <span className="font-mono text-[12px] text-muted-foreground">
      {label}
    </span>
  );
}
