/**
 * Consistent page header with title and optional right-side toolbar/actions.
 * @param {{ title: string, description?: string, actions?: React.ReactNode }} props
 */
export function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-col gap-0.5">
        <h1 className="text-[20px] leading-[28px] font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        {description ? (
          <p className="text-[14px] text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </div>
  );
}
