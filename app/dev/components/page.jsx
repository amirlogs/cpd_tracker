import { PageHeader } from "@/components/layout/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { StatusDot } from "@/components/data/StatusDot";
import { PlatformTag } from "@/components/data/PlatformTag";
import { SolvedCell } from "@/components/data/SolvedCell";
import { AttendanceCell } from "@/components/data/AttendanceCell";
import { ProgressBar } from "@/components/data/ProgressBar";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata = {
  title: "UI Components Preview",
};

export default function ComponentsPreviewPage() {
  return (
    <main
      className="w-full mx-auto px-4 md:px-6 py-8 flex flex-col gap-8"
      style={{ maxWidth: "1100px" }}
    >
      <PageHeader
        title="Component & Token Preview"
        description="Design system primitives for Bootcamp Tracker."
        actions={
          <>
            <Button variant="outline">Secondary</Button>
            <Button>Primary Action</Button>
          </>
        }
      />

      <section className="flex flex-col gap-3">
        <h2 className="text-[16px] font-semibold text-foreground">
          Controls & Status Badges
        </h2>
        <div className="border border-border rounded-lg p-4 flex flex-wrap items-center gap-6 bg-background">
          <div className="w-56">
            <Input placeholder="Search students..." />
          </div>
          <div className="flex items-center gap-4">
            <StatusDot status="ok" />
            <StatusDot status="failed" title="API timeout" />
            <StatusDot status="never" />
          </div>
          <div className="flex items-center gap-3">
            <PlatformTag platform="codeforces" />
            <PlatformTag platform="leetcode" />
          </div>
          <div className="flex items-center gap-2">
            <AttendanceCell status="present" />
            <AttendanceCell status="late" />
            <AttendanceCell status="absent" />
            <AttendanceCell status="excused" />
            <AttendanceCell status={null} />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[16px] font-semibold text-foreground">
          Table, Progress & Solved Cells
        </h2>
        <DataTable>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-surface-low h-11">
                <th className="px-4 text-[12px] font-medium text-muted-foreground">
                  Student
                </th>
                <th className="px-4 text-[12px] font-medium text-muted-foreground">
                  Handle
                </th>
                <th className="px-4 text-[12px] font-medium text-muted-foreground">
                  Progress
                </th>
                <th className="px-4 text-[12px] font-medium text-muted-foreground text-center">
                  Solved
                </th>
                <th className="px-4 text-[12px] font-medium text-muted-foreground text-center">
                  Late (Manual)
                </th>
                <th className="px-4 text-[12px] font-medium text-muted-foreground text-center">
                  Unsolved (Manual)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr className="h-11 hover:bg-surface-low transition-colors">
                <td className="px-4 font-medium text-foreground">Aarav Mehta</td>
                <td className="px-4 font-mono text-[12px] text-muted-foreground">
                  aarav_m
                </td>
                <td className="px-4">
                  <ProgressBar value={92} />
                </td>
                <td className="px-4">
                  <SolvedCell status="solved" />
                </td>
                <td className="px-4">
                  <SolvedCell status="late" manual />
                </td>
                <td className="px-4">
                  <SolvedCell status="unsolved" manual />
                </td>
              </tr>
              <tr className="h-11 hover:bg-surface-low transition-colors">
                <td className="px-4 font-medium text-foreground">Omar Farooq</td>
                <td className="px-4 font-mono text-[12px] text-muted-foreground">
                  omar_f
                </td>
                <td className="px-4">
                  <ProgressBar value={58} />
                </td>
                <td className="px-4">
                  <SolvedCell status="solved" manual />
                </td>
                <td className="px-4">
                  <SolvedCell status="unsolved" />
                </td>
                <td className="px-4">
                  <SolvedCell status="unsolved" />
                </td>
              </tr>
            </tbody>
          </table>
        </DataTable>
      </section>

      <section className="grid md:grid-cols-2 gap-4">
        <EmptyState
          title="No problems yet"
          description="Paste Codeforces or LeetCode links in the admin panel to start tracking."
        />
        <ErrorState message="Could not reach Codeforces API. Showing cached data." />
      </section>
    </main>
  );
}
