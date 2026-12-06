import { formatDistanceToNowStrict } from "date-fns";
import { getSelectedStudentId } from "@/lib/identity";
import { getStandings } from "@/services/standings";
import { PageHeader } from "@/components/shell/PageHeader";
import { YouStrip } from "@/components/standings/YouStrip";
import { StandingsCard } from "@/components/standings/StandingsCard";
import { ErrorState } from "@/components/data/ErrorState";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Standings",
};

export default async function StandingsPage({ searchParams }) {
  const params = await searchParams;
  const scope = params?.scope === "week" ? "week" : "all";

  let data = null;
  let meStudentId = null;
  let error = null;

  try {
    meStudentId = await getSelectedStudentId();
    data = await getStandings({ scope, meStudentId });
  } catch (err) {
    error = err instanceof Error ? err.message : "Failed to load standings.";
  }

  if (error) {
    return (
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6">
        <ErrorState message={error} />
      </main>
    );
  }

  const freshnessText = data.lastSyncedAt
    ? `Updated ${formatDistanceToNowStrict(new Date(data.lastSyncedAt), {
        addSuffix: true,
      })}`
    : "Not synced yet";

  const pickerStudents = data.rows.map((r) => ({
    _id: r.studentId,
    name: r.name,
  }));

  return (
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
      <PageHeader
        eyebrow={scope === "week" ? "This week" : "Overall"}
        title="Standings"
        subtitle={
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-1.5 h-1.5 rounded-full bg-solved shrink-0"
              aria-hidden="true"
            />
            {freshnessText}
          </span>
        }
      />

      <YouStrip
        you={data.you}
        students={pickerStudents}
        selectedStudentId={meStudentId}
      />

      <StandingsCard data={data} meStudentId={meStudentId} />
    </main>
  );
}
