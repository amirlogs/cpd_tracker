import { getLeaderboard } from "@/services/leaderboard";
import { LeaderboardView } from "@/components/leaderboard/LeaderboardView";
import { ErrorState } from "@/components/data/ErrorState";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Leaderboard",
};

export default async function LeaderboardPage({ searchParams }) {
  const params = await searchParams;
  const filter = ["all", "week", "assignment"].includes(params?.filter)
    ? params.filter
    : "all";
  const assignmentId = params?.assignmentId || undefined;

  let data = null;
  let error = null;

  try {
    data = await getLeaderboard({ filter, assignmentId });
  } catch (err) {
    error =
      err instanceof Error ? err.message : "Failed to load leaderboard data.";
  }

  return (
    <main
      className="flex-1 w-full mx-auto px-4 md:px-6 py-6 md:py-8"
      style={{ maxWidth: "1100px" }}
    >
      {error ? <ErrorState message={error} /> : <LeaderboardView data={data} />}
    </main>
  );
}
