import { Button } from "@/components/ui/button";

/**
 * Clean error banner with optional retry handler.
 * @param {{ message?: string, onRetry?: () => void }} props
 */
export function ErrorState({
  message = "Something went wrong while loading data.",
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="border border-danger/30 rounded-lg bg-danger-container px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <p className="text-[14px] text-danger">{message}</p>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
