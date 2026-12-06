import { isAdmin } from "@/lib/auth";
import { getProgressGrid } from "@/services/grid";
import { ProgressGridView } from "@/components/grid/ProgressGridView";
import { ErrorState } from "@/components/data/ErrorState";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Progress Grid",
};

export default async function ProgressPage({ searchParams }) {
  const params = await searchParams;
  const assignmentId = params?.assignmentId || undefined;

  let data = null;
  let admin = false;
  let error = null;

  try {
    [data, admin] = await Promise.all([
      getProgressGrid({ assignmentId }),
      isAdmin(),
    ]);
  } catch (err) {
    error =
      err instanceof Error ? err.message : "Failed to load progress grid.";
  }

  return (
    <main className="flex-1 w-full px-4 md:px-6 py-6 md:py-8">
      {error ? (
        <div className="mx-auto" style={{ maxWidth: "1100px" }}>
          <ErrorState message={error} />
        </div>
      ) : (
        <ProgressGridView data={data} isAdmin={admin} />
      )}
    </main>
  );
}
