import { format } from "date-fns";
import { getProblemsByAssignment } from "@/services/grid";
import { DataTable } from "@/components/data/DataTable";
import { PlatformTag } from "@/components/data/PlatformTag";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Problems",
};

export default async function ProblemsPage() {
  let groups = [];
  let error = null;

  try {
    groups = await getProblemsByAssignment();
  } catch (err) {
    error = err instanceof Error ? err.message : "Failed to load problems.";
  }

  return (
    <main
      className="flex-1 w-full mx-auto px-4 md:px-6 py-6 md:py-8 flex flex-col gap-8"
      style={{ maxWidth: "1100px" }}
    >
      {error ? (
        <ErrorState message={error} />
      ) : groups.length === 0 ? (
        <EmptyState
          title="No problems yet"
          description="Problems and assignments added by the admin will appear here."
        />
      ) : (
        groups.map((group) => (
          <section key={group._id} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-foreground">
                {group.title}
              </h2>
              <div className="flex items-center gap-4 text-[12px] text-muted-foreground tabular-nums">
                {group.deadline ? (
                  <span>
                    Due {format(new Date(group.deadline), "MMM d, yyyy")}
                  </span>
                ) : null}
                <span>
                  Avg {group.avgSolved} / {group.totalStudents} solved
                </span>
              </div>
            </div>

            <DataTable>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-low h-11">
                    <th
                      scope="col"
                      className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap w-24"
                    >
                      Platform
                    </th>
                    <th
                      scope="col"
                      className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap"
                    >
                      Problem
                    </th>
                    <th
                      scope="col"
                      className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap text-right"
                    >
                      Solved
                    </th>
                    <th
                      scope="col"
                      className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap text-right w-20"
                    >
                      Link
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {group.problems.map((problem) => (
                    <tr
                      key={problem._id}
                      className="h-11 hover:bg-surface-low transition-colors duration-150"
                    >
                      <td className="px-4 whitespace-nowrap">
                        <PlatformTag platform={problem.platform} />
                      </td>
                      <td className="px-4 font-medium text-foreground whitespace-nowrap">
                        {problem.title}
                      </td>
                      <td className="px-4 tabular-nums text-right text-foreground whitespace-nowrap">
                        {problem.solvedCount} / {group.totalStudents}
                      </td>
                      <td className="px-4 text-right whitespace-nowrap">
                        <a
                          href={problem.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[12px] font-medium text-primary hover:underline"
                        >
                          Open
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTable>
          </section>
        ))
      )}
    </main>
  );
}
