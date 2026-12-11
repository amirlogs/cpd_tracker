import { isAdmin } from "@/lib/auth";
import { getSelectedStudentId } from "@/lib/identity";
import { getProgressGrid } from "@/services/grid";
import { getAllHelpRequestMap } from "@/services/helpRequests";
import { PageHeader } from "@/components/shell/PageHeader";
import { ProgressMatrix } from "@/components/standings/ProgressMatrix";
import { ErrorState } from "@/components/data/ErrorState";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Progress",
};

export default async function ProgressPage({ searchParams }) {
  const params = await searchParams;
  const assignmentId = params?.assignmentId || undefined;

  let data = null;
  let meStudentId = null;
  let admin = false;
  let helpMap = {};
  let error = null;

  try {
    [data, meStudentId, admin, helpMap] = await Promise.all([
      getProgressGrid({ assignmentId }),
      getSelectedStudentId(),
      isAdmin(),
      getAllHelpRequestMap(),
    ]);
  } catch (err) {
    error = err instanceof Error ? err.message : "Failed to load progress grid.";
  }

  return (
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
      <PageHeader
        eyebrow="Matrix"
        title="Progress"
        subtitle={
          admin ? "Admin mode: click any cell to override solve status." : undefined
        }
      />

      {error ? (
        <ErrorState message={error} />
      ) : (
        <ProgressMatrix
          data={data}
          meStudentId={meStudentId}
          isAdmin={admin}
          helpMap={helpMap}
        />
      )}
    </main>
  );
}
