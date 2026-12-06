/**
 * Clean bordered empty state with optional action element.
 * @param {{ title: string, description?: string, action?: React.ReactNode }} props
 */
export function EmptyState({ title, description, action }) {
  return (
    <div className="border border-border rounded-lg bg-surface-low px-6 py-10 text-center flex flex-col items-center gap-2">
      <p className="text-[14px] font-medium text-foreground">{title}</p>
      {description ? (
        <p className="text-[14px] text-muted-foreground max-w-md">{description}</p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
