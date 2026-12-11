import { ExternalLink } from "lucide-react";
import { getProblemsFlat } from "@/services/grid";
import { getAllHelpRequestMap } from "@/services/helpRequests";
import { getSelectedStudentId } from "@/lib/identity";
import { connectDB } from "@/lib/db";
import Student from "@/models/Student";
import { indexToLetter } from "@/services/standings";
import { PageHeader } from "@/components/shell/PageHeader";
import { PlatformTag } from "@/components/data/PlatformTag";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { HelpButton } from "@/components/problems/HelpButton";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Problems",
};

function MetaChips({ problem }) {
  const level =
    problem.rating != null
      ? `Rating ${problem.rating}`
      : problem.difficulty || null;
  const chips = [
    ...(level ? [level] : []),
    ...(problem.tags || []),
  ];
  if (chips.length === 0) return null;
  return (
    <span className="ml-2 inline-flex flex-wrap items-center gap-1 align-middle">
      {chips.map((chip) => (
        <span
          key={chip}
          className="inline-flex items-center rounded-full border border-hairline bg-paper px-1.5 py-px text-[10px] font-medium text-muted-text whitespace-nowrap"
        >
          {chip}
        </span>
      ))}
    </span>
  );
}

export default async function ProblemsPage() {
  let problems = [];
  let totalStudents = 0;
  let error = null;
  let meStudentId = null;
  let myHelpMap = {};
  let students = [];
  let helpMap = {};

  try {
    meStudentId = await getSelectedStudentId();
    const flat = await getProblemsFlat(meStudentId);
    problems = flat.problems;
    totalStudents = flat.totalStudents;
    await connectDB();
    const [studentRows, allHelpMap] = await Promise.all([
      Student.find({ active: true }, { name: 1 }).sort({ name: 1 }).lean(),
      getAllHelpRequestMap(),
    ]);
    students = studentRows.map((s) => ({ _id: String(s._id), name: s.name }));
    helpMap = allHelpMap;
    myHelpMap = meStudentId ? allHelpMap[meStudentId] || {} : {};
  } catch (err) {
    error = err instanceof Error ? err.message : "Failed to load problems.";
  }

  return (
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
      <PageHeader eyebrow="All problems" title="Problems" />

      {error ? (
        <ErrorState message={error} />
      ) : problems.length === 0 ? (
        <EmptyState
          title="No problems yet"
          description="Problems added by the admin will appear here."
        />
      ) : (
        <section className="rounded-[10px] border border-hairline bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="h-[46px] border-b border-hairline bg-paper/30">
                  <th
                    scope="col"
                    className="px-4 text-[12px] font-medium text-muted-text whitespace-nowrap"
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
                  <th
                    scope="col"
                    className="px-4 w-36 text-right text-[12px] font-medium text-muted-text whitespace-nowrap"
                  >
                    Help
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {problems.map((problem, idx) => (
                  <tr
                    key={problem._id}
                    className="h-[52px] hover:bg-paper/60 transition-colors duration-120"
                  >
                    <td className="px-4 font-mono text-[13px] font-medium text-ink whitespace-nowrap">
                      {indexToLetter(idx)}
                    </td>
                    <td className="px-4 font-medium text-ink">
                      {problem.title}
                      <MetaChips problem={problem} />
                    </td>
                    <td className="px-4 whitespace-nowrap">
                      <PlatformTag platform={problem.platform} />
                    </td>
                    <td className="px-4 text-right font-mono text-[13px] text-ink tabular-nums whitespace-nowrap">
                      {problem.solvedCount}/{totalStudents}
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
                    <td className="px-4 text-right whitespace-nowrap">
                      <HelpButton
                        problem={problem}
                        solvedByMe={problem.solvedByMe}
                        myRequestStatus={myHelpMap[problem._id] || null}
                        hasIdentity={Boolean(meStudentId)}
                        students={students}
                        initialStudentId={meStudentId}
                        helpMap={helpMap}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
