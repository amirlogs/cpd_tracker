/**
 * Skeleton placeholder matching the Standings/table card layout.
 */
export function Skeleton({ rows = 6 }) {
  return (
    <div className="border border-hairline rounded-[10px] overflow-hidden bg-surface">
      <div className="h-[46px] bg-paper border-b border-hairline px-4 flex items-center gap-4">
        <div className="h-3.5 w-16 rounded-[4px] bg-tint animate-pulse" />
        <div className="h-3.5 w-32 rounded-[4px] bg-tint animate-pulse" />
        <div className="h-3.5 w-16 rounded-[4px] bg-tint animate-pulse ml-auto" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-[52px] border-b border-hairline last:border-b-0 px-4 flex items-center gap-3"
        >
          <div className="h-4 w-6 rounded-[4px] bg-tint animate-pulse" />
          <div className="w-7 h-7 rounded-full bg-tint animate-pulse shrink-0" />
          <div className="h-4 w-36 rounded-[4px] bg-tint animate-pulse" />
          <div className="h-4 w-12 rounded-[4px] bg-tint animate-pulse ml-auto" />
        </div>
      ))}
    </div>
  );
}
