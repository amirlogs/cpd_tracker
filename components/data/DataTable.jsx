import { cn } from "@/lib/utils";

/**
 * Standard bordered table container matching the design system:
 * 1px border, 8px radius, horizontal scroll, no shadows.
 * @param {{ children: React.ReactNode, className?: string }} props
 */
export function DataTable({ children, className }) {
  return (
    <div
      className={cn(
        "border border-border rounded-lg overflow-hidden bg-background",
        className
      )}
    >
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}
