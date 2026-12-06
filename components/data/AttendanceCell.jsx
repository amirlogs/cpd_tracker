import { cn } from "@/lib/utils";

const STATUS_MAP = {
  present: {
    letter: "P",
    label: "Present",
    cls: "bg-solved/10 text-solved",
  },
  late: {
    letter: "L",
    label: "Late",
    cls: "bg-late/15 text-ink",
  },
  absent: {
    letter: "A",
    label: "Absent",
    cls: "bg-danger/10 text-danger",
  },
  excused: {
    letter: "E",
    label: "Excused",
    cls: "bg-tint text-muted-text",
  },
};

/**
 * Compact 28px single-letter attendance cell (P / L / A / E).
 * @param {{ status?: "present" | "late" | "absent" | "excused" | null }} props
 */
export function AttendanceCell({ status }) {
  if (!status || !STATUS_MAP[status]) {
    return (
      <span
        className="inline-flex items-center justify-center w-7 h-7 rounded-[6px] bg-tint text-[12px] text-muted-text"
        aria-label="Not marked"
      >
        –
      </span>
    );
  }

  const cfg = STATUS_MAP[status];
  return (
    <span
      title={cfg.label}
      aria-label={cfg.label}
      className={cn(
        "inline-flex items-center justify-center w-7 h-7 rounded-[6px] font-mono text-[12px] font-medium",
        cfg.cls
      )}
    >
      {cfg.letter}
    </span>
  );
}
