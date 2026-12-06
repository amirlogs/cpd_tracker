import { format, formatDistanceToNowStrict } from "date-fns";
import { isAdmin } from "@/lib/auth";
import { getSelectedStudentId } from "@/lib/identity";
import { getStandings } from "@/services/standings";
import { PageHeader } from "@/components/shell/PageHeader";
import { AssignmentSwitcher } from "@/components/standings/AssignmentSwitcher";
import { YouStrip } from "@/components/standings/YouStrip";
import { StandingsCard } from "@/components/standings/StandingsCard";
import { ErrorState } from "@/components/data/ErrorState";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Standings",
};

export default async function StandingsPage({ searchParams }) {
  const params = await searchParams;
  const scope = ["assignment", "week", "all"].includes(params?.scope)
    ? params.scope
    : "assignment";
  const assignmentId = params?.assignmentId || undefined;

  let data = null;
  let admin = false;
  let meStudentId = null;
  let error = null;

  try {
    [meStudentId, admin] = await Promise.all([
      getSelectedStudentId(),
      isAdmin(),
    ]);
    data = await getStandings({ scope, assignmentId, meStudentId });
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

  const assignmentTitle =
    scope === "assignment" && data.selectedAssignment
      ? data.selectedAssignment.title
      : scope === "week"
        ? "This week"
        : "All time";

  const eyebrow =
    scope === "assignment" && data.selectedAssignment?.deadline
      ? `Due ${format(new Date(data.selectedAssignment.deadline), "EEEE, MMM d")}`
      : "Contest scoreboard";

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
        eyebrow={eyebrow}
        title={assignmentTitle}
        subtitle={
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-1.5 h-1.5 rounded-full bg-solved shrink-0"
              aria-hidden="true"
            />
            {freshnessText}
          </span>
        }
        actions={
          <AssignmentSwitcher
            assignments={data.assignments}
            selectedId={data.selectedAssignment?._id}
            scope={scope}
          />
        }
      />

      <YouStrip
        you={data.you}
        students={pickerStudents}
        selectedStudentId={meStudentId}
      />

      <StandingsCard data={data} meStudentId={meStudentId} isAdmin={admin} />
    </main>
  );
}
