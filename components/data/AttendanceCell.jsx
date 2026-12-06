import { cn } from "@/lib/utils";

const STATUS_MAP = {
  present: {
    letter: "P",
    label: "Present",
    cls: "bg-solved-container text-solved",
  },
  late: {
    letter: "L",
    label: "Late",
    cls: "bg-late-container text-late",
  },
  absent: {
    letter: "A",
    label: "Absent",
    cls: "bg-danger-container text-danger",
  },
  excused: {
    letter: "E",
    label: "Excused",
    cls: "bg-surface-container text-muted-foreground",
  },
};

/**
 * Compact single-letter attendance badge (P / L / A / E).
 * @param {{ status?: "present" | "late" | "absent" | "excused" | null }} props
 */
export function AttendanceCell({ status }) {
  if (!status || !STATUS_MAP[status]) {
    return (
      <span className="text-[12px] text-muted-foreground" aria-label="Not marked">
        —
      </span>
    );
  }

  const cfg = STATUS_MAP[status];
  return (
    <span
      title={cfg.label}
      aria-label={cfg.label}
      className={cn(
        "inline-flex items-center justify-center w-6 h-6 rounded-sm text-[12px] font-medium",
        cfg.cls
      )}
    >
      {cfg.letter}
    </span>
  );
}
