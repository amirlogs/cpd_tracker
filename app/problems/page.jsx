import { format } from "date-fns";
import { ExternalLink } from "lucide-react";
import { getProblemsByAssignment } from "@/services/grid";
import { indexToLetter } from "@/services/standings";
import { PageHeader } from "@/components/shell/PageHeader";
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
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
      <PageHeader
        eyebrow="Assignments"
        title="Problems"
      />

      {error ? (
        <ErrorState message={error} />
      ) : groups.length === 0 ? (
        <EmptyState
          title="No problems yet"
          description="Problems and assignments added by the admin will appear here."
        />
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map((group) => (
            <section
              key={group._id}
              className="rounded-[10px] border border-hairline bg-surface overflow-hidden"
            >
              <div className="px-4 py-3.5 border-b border-hairline bg-paper/60 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[16px] font-medium text-ink">
                  {group.title}
                </h2>
                <div className="flex flex-wrap items-center gap-4 text-[12px] text-muted-text tabular-nums">
                  {group.deadline ? (
                    <span>
                      Due {format(new Date(group.deadline), "MMM d, yyyy")}
                    </span>
                  ) : null}
                  <span>
                    {group.avgSolved} / {group.totalStudents} solved by class
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="h-[46px] border-b border-hairline bg-paper/30">
                      <th
                        scope="col"
                        className="px-4 w-14 text-[12px] font-medium text-muted-text whitespace-nowrap"
                      >
                        #
                      </th>
                      <th
                        scope="col"
                        className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap"
                      >
                        Problem
                      </th>
                      <th
                        scope="col"
                        className="px-4 w-24 text-[12px] font-medium text-muted-text whitespace-nowrap"
                      >
                        Platform
                      </th>
                      <th
                        scope="col"
                        className="px-4 text-right text-[12px] font-medium text-muted-text whitespace-nowrap"
                      >
                        Solved by
                      </th>
                      <th
                        scope="col"
                        className="px-4 w-20 text-right text-[12px] font-medium text-muted-text whitespace-nowrap"
                      >
                        Link
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {group.problems.map((problem, idx) => (
                      <tr
                        key={problem._id}
                        className="h-[52px] hover:bg-paper/60 transition-colors duration-120"
                      >
                        <td className="px-4 font-mono text-[13px] font-medium text-ink whitespace-nowrap">
                          {indexToLetter(idx)}
                        </td>
                        <td className="px-4 font-medium text-ink whitespace-nowrap">
                          {problem.title}
                        </td>
                        <td className="px-4 whitespace-nowrap">
                          <PlatformTag platform={problem.platform} />
                        </td>
                        <td className="px-4 text-right font-mono text-[13px] text-ink tabular-nums whitespace-nowrap">
                          {problem.solvedCount}/{group.totalStudents}
                        </td>
                        <td className="px-4 text-right whitespace-nowrap">
                          <a
                            href={problem.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[13px] font-medium text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink rounded-[4px]"
                          >
                            Open
                            <ExternalLink size={12} strokeWidth={1.75} aria-hidden="true" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
