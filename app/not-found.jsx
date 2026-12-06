import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-4 py-16 text-center gap-3">
      <h1 className="text-[20px] font-semibold text-foreground">
        Page not found
      </h1>
      <p className="text-[14px] text-muted-foreground max-w-md">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="mt-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-[14px] font-medium hover:bg-primary/90 transition-colors"
      >
        Back to Leaderboard
      </Link>
    </main>
  );
}
