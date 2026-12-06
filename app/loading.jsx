export default function Loading() {
  return (
    <main
      className="flex-1 w-full mx-auto px-4 md:px-6 py-6 md:py-8 flex flex-col gap-5"
      style={{ maxWidth: "1100px" }}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="h-8 w-56 rounded-md bg-surface-container animate-pulse" />
        <div className="h-8 w-32 rounded-md bg-surface-container animate-pulse" />
      </div>
      <div className="border border-border rounded-lg overflow-hidden bg-background">
        <div className="h-11 bg-surface-low border-b border-border" />
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-11 border-b border-border last:border-b-0 px-4 flex items-center gap-4"
          >
            <div className="h-4 w-40 rounded bg-surface-container animate-pulse" />
            <div className="h-4 w-20 rounded bg-surface-container animate-pulse ml-auto" />
          </div>
        ))}
      </div>
    </main>
  );
}
