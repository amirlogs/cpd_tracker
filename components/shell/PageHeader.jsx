/**
 * Page header with optional eyebrow label, 28px/500 title, and right-side actions.
 * @param {{
 *   eyebrow?: string,
 *   title: string,
 *   actions?: React.ReactNode,
 *   subtitle?: React.ReactNode
 * }} props
 */
export function PageHeader({ eyebrow, title, actions, subtitle }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
      <div className="flex flex-col gap-1">
        {eyebrow ? (
          <p className="text-[12px] text-muted-text">{eyebrow}</p>
        ) : null}
        <h1 className="text-[22px] md:text-[28px] leading-[28px] md:leading-[34px] font-medium tracking-[-0.02em] text-ink">
          {title}
        </h1>
        {subtitle ? (
          <div className="text-[12px] text-muted-text">{subtitle}</div>
        ) : null}
      </div>

      {actions ? (
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      ) : null}
    </div>
  );
}
