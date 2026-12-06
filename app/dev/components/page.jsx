import { PageHeader } from "@/components/shell/PageHeader";
import { YouStrip } from "@/components/standings/YouStrip";
import { StatusCell } from "@/components/standings/StatusCell";
import { ColumnHeader } from "@/components/standings/ColumnHeader";
import { AttendanceCell } from "@/components/data/AttendanceCell";
import { StatusDot } from "@/components/data/StatusDot";
import { StudentCell } from "@/components/data/StudentCell";
import { SearchInput } from "@/components/data/SearchInput";
import { Skeleton } from "@/components/data/Skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Components Preview",
};

const FAKE_YOU = {
  studentId: "s1",
  name: "Abebe Bikila",
  rank: 2,
  totalStudents: 24,
  solvedCount: 4,
  totalProblems: 6,
  attendancePct: 92,
  nextToSolve: [
    {
      _id: "p5",
      letter: "E",
      title: "Can I Square?",
      platform: "codeforces",
      url: "https://codeforces.com/contest/1915/problem/C",
    },
    {
      _id: "p6",
      letter: "F",
      title: "Number of Islands",
      platform: "leetcode",
      url: "https://leetcode.com/problems/number-of-islands/",
    },
  ],
  moreUnsolvedCount: 0,
  hasAssignmentProblems: true,
};

export default function ComponentsPreviewPage() {
  return (
    <main className="w-full max-w-[1200px] mx-auto px-4 md:px-6 py-6 flex flex-col gap-5">
      <PageHeader
        eyebrow="Design system · Warm paper & ink"
        title="Component Preview"
        actions={
          <>
            <Button variant="outline">Secondary</Button>
            <Button>Primary action</Button>
          </>
        }
      />

      <YouStrip you={FAKE_YOU} />
      <YouStrip
        you={null}
        students={[{ _id: "s1", name: "Abebe Bikila" }]}
        selectedStudentId={null}
      />

      <section className="rounded-[10px] border border-hairline bg-surface p-4 flex flex-wrap items-center gap-6">
        <SearchInput placeholder="Search students..." className="w-56" />

        <div className="flex items-center gap-2">
          <ColumnHeader
            problem={{
              letter: "A",
              platform: "codeforces",
              title: "Is It a Cat?",
              url: "#a",
            }}
          />
          <StatusCell status="solved" />
          <StatusCell status="solved" manual />
          <StatusCell status="late" />
          <StatusCell status="late" manual />
          <StatusCell status="unsolved" />
          <StatusCell status="unsolved" manual />
        </div>

        <div className="flex items-center gap-2">
          <AttendanceCell status="present" />
          <AttendanceCell status="late" />
          <AttendanceCell status="absent" />
          <AttendanceCell status="excused" />
          <AttendanceCell status={null} />
        </div>

        <div className="flex items-center gap-4">
          <StatusDot status="ok" />
          <StatusDot status="failed" title="API timeout" />
          <StatusDot status="never" />
        </div>
      </section>

      <section className="rounded-[10px] border border-hairline bg-surface p-4 flex flex-wrap items-center gap-8">
        <StudentCell
          name="Abebe Bikila"
          cfHandle="tourist"
          lcUsername="neal_wu"
        />
        <StudentCell name="ሰላማዊት ግርማ (Selamawit)" cfHandle="selam_cp" />
      </section>

      <Skeleton rows={3} />

      <div className="grid md:grid-cols-2 gap-4">
        <EmptyState
          title="No problems yet"
          description="Add Codeforces or LeetCode links in Admin to get started."
        />
        <ErrorState message="Could not reach Codeforces API. Showing cached data." />
      </div>
    </main>
  );
}
