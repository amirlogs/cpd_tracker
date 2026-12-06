import Link from "next/link";
import { formatDistanceToNowStrict } from "date-fns";

/**
 * Quiet centered footer with sync freshness and the single public Admin link.
 * @param {{ lastSyncedAt?: string | null }} props
 */
export function Footer({ lastSyncedAt = null }) {
  const freshness = lastSyncedAt
    ? `Updated ${formatDistanceToNowStrict(new Date(lastSyncedAt), {
        addSuffix: true,
      })}`
    : "Not synced yet";

  return (
    <footer className="py-6 pb-20 md:pb-8 px-4 text-center text-[12px] text-muted-text">
      <div className="inline-flex items-center gap-2">
        <span>{freshness}</span>
        <span aria-hidden="true">·</span>
        <Link
          href="/admin/students"
          className="hover:text-ink transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink rounded-[4px]"
        >
          Admin
        </Link>
      </div>
    </footer>
  );
}
