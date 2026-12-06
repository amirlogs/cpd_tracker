/**
 * Returns up to 2 uppercase initials for an avatar circle.
 * @param {string} name
 */
function getInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Student cell with 28px initials avatar, name, and muted mono handle underneath.
 * @param {{ name: string, cfHandle?: string, lcUsername?: string }} props
 */
export function StudentCell({ name, cfHandle, lcUsername }) {
  const handle = cfHandle || lcUsername;
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <span
        className="w-7 h-7 rounded-full bg-tint text-ink text-[11px] font-medium flex items-center justify-center shrink-0"
        aria-hidden="true"
      >
        {getInitials(name)}
      </span>
      <div className="flex flex-col min-w-0">
        <span className="text-[14px] font-medium text-ink truncate leading-[18px]">
          {name}
        </span>
        {handle ? (
          <span className="font-mono text-[11px] leading-[14px] text-muted-text truncate">
            {handle}
          </span>
        ) : null}
      </div>
    </div>
  );
}
