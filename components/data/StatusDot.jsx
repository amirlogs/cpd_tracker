import { cn } from "@/lib/utils";

const STATE_CONFIG = {
  ok: { dot: "bg-solved", text: "text-solved", label: "OK" },
  failed: { dot: "bg-danger", text: "text-danger", label: "Failed" },
  never: { dot: "bg-muted-foreground", text: "text-muted-foreground", label: "Never" },
};

/**
 * Small colored dot + status text for student sync status.
 * @param {{ status: "ok" | "failed" | "never", title?: string }} props
 */
export function StatusDot({ status, title }) {
  const cfg = STATE_CONFIG[status] || STATE_CONFIG.never;
  return (
    <span
      title={title}
      className={cn("inline-flex items-center gap-1.5 text-[12px] font-medium", cfg.text)}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", cfg.dot)} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}
