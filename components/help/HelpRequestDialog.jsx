"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PlatformTag } from "@/components/data/PlatformTag";
import { SearchableSelect } from "@/components/help/SearchableSelect";
import {
  getOpenRequestedProblems,
  getUnsolvedProblems,
} from "@/lib/helpButton";

/**
 * Two-step "Need help" wizard shared by /problems and /progress.
 * Step 1 chooses the student's name by searching (persisted via /api/identity);
 * Step 2 chooses the question and submits via /api/help-requests.
 *
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   students?: Array<{ _id: string, name: string }>,
 *   initialStudentId?: string | null,
 *   problems?: Array<{ _id: string, title: string, platform?: string }>,
 *   solvedStudentIdsByProblem?: Record<string, string[]>,
 *   helpMap?: Record<string, Record<string, string>>,
 *   fixedProblemId?: string | null,
 * }} props
 */
export function HelpRequestDialog({
  open,
  onOpenChange,
  students = [],
  initialStudentId = null,
  problems = [],
  solvedStudentIdsByProblem = {},
  helpMap = {},
  fixedProblemId = null,
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedProblemId, setSelectedProblemId] = useState(fixedProblemId || "");
  const [pending, setPending] = useState(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setStep(1);
      setSelectedStudentId("");
      setSelectedProblemId(fixedProblemId || "");
      setPending(null);
    }
    wasOpenRef.current = open;
  }, [open, fixedProblemId]);

  const selectedStudent = students.find((s) => s._id === selectedStudentId) || null;
  const fixedProblem = fixedProblemId
    ? problems.find((p) => String(p._id) === String(fixedProblemId)) || null
    : null;

  const unsolved = useMemo(
    () => getUnsolvedProblems(problems, solvedStudentIdsByProblem, selectedStudentId),
    [problems, solvedStudentIdsByProblem, selectedStudentId]
  );
  const openRequested = useMemo(
    () => getOpenRequestedProblems(problems, helpMap, selectedStudentId),
    [problems, helpMap, selectedStudentId]
  );
  const candidates = useMemo(() => {
    const openIds = new Set(openRequested.map((p) => String(p._id)));
    return unsolved.filter((p) => !openIds.has(String(p._id)));
  }, [unsolved, openRequested]);

  const fixedSolved = Boolean(
    fixedProblem &&
      (solvedStudentIdsByProblem[String(fixedProblem._id)] || [])
        .map(String)
        .includes(String(selectedStudentId))
  );
  const fixedOpen = Boolean(
    fixedProblem &&
      helpMap?.[String(selectedStudentId)]?.[String(fixedProblem._id)] === "open"
  );

  const effectiveProblemId = fixedProblemId || selectedProblemId;
  const canSubmit =
    Boolean(effectiveProblemId) &&
    (fixedProblemId
      ? !fixedSolved && !fixedOpen
      : candidates.some((p) => String(p._id) === String(effectiveProblemId)));

  async function handleContinue() {
    setPending("continue");
    try {
      if (selectedStudentId !== (initialStudentId || "")) {
        const res = await fetch("/api/identity", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ studentId: selectedStudentId }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast.error(json.error || "Failed to save your name");
          return;
        }
      }
      setStep(2);
      router.refresh();
    } catch {
      toast.error("Network error, please try again");
    } finally {
      setPending(null);
    }
  }

  async function handleSubmit() {
    setPending("submit");
    try {
      const res = await fetch("/api/help-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId: effectiveProblemId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json.error || "Failed to request help");
        return;
      }
      toast.success("Help requested — an admin can see it now");
      onOpenChange(false);
      router.refresh();
    } catch {
      toast.error("Network error, please try again");
    } finally {
      setPending(null);
    }
  }

  async function handleWithdraw(problemId) {
    setPending(`withdraw:${problemId}`);
    try {
      const res = await fetch(
        `/api/help-requests?problemId=${encodeURIComponent(problemId)}`,
        { method: "DELETE" }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json.error || "Failed to withdraw help request");
        return;
      }
      toast.success("Help request removed");
      onOpenChange(false);
      router.refresh();
    } catch {
      toast.error("Network error, please try again");
    } finally {
      setPending(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {step === 1 ? (
          <>
            <DialogHeader>
              <DialogTitle>Need help?</DialogTitle>
              <DialogDescription>
                First, confirm who is asking for help.
              </DialogDescription>
            </DialogHeader>

            <div className="mt-2">
              <SearchableSelect
                id="help-request-student"
                label="Your name"
                placeholder="Search your name…"
                options={students.map((s) => ({
                  value: s._id,
                  label: s.name,
                  searchText: s.name,
                }))}
                value={selectedStudentId}
                onChange={setSelectedStudentId}
                emptyText="No students match your search"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={pending !== null}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={!selectedStudentId || pending !== null}
                onClick={handleContinue}
              >
                {pending === "continue" ? "Saving..." : "Continue"}
              </Button>
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Which problem?</DialogTitle>
              <DialogDescription>
                {selectedStudent
                  ? `For ${selectedStudent.name}. `
                  : ""}
                {fixedProblem
                  ? "Confirm the problem you need help with."
                  : "Choose the problem you're stuck on."}
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-3 mt-2">
              {fixedProblem ? (
                <div className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-medium text-ink">
                    Problem
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="text-[14px] font-medium text-ink">
                      {fixedProblem.title}
                    </span>
                    {fixedProblem.platform ? (
                      <PlatformTag platform={fixedProblem.platform} />
                    ) : null}
                  </span>
                </div>
              ) : (
                <SearchableSelect
                  id="help-request-problem"
                  label="Problem"
                  placeholder="Search problems…"
                  options={candidates.map((p) => ({
                    value: p._id,
                    label: p.title,
                    searchText: `${p.title} ${p.problemId || ""} ${p.platform || ""}`,
                  }))}
                  value={selectedProblemId}
                  onChange={setSelectedProblemId}
                  emptyText="No problems match your search"
                />
              )}

              {fixedSolved ? (
                <p className="rounded-[8px] border border-hairline bg-paper px-3 py-2 text-[13px] text-muted-text">
                  You&apos;ve already solved this problem.
                </p>
              ) : null}

              {fixedOpen ? (
                <p className="rounded-[8px] border border-hairline bg-paper px-3 py-2 text-[13px] text-muted-text">
                  You already requested help for this problem.
                </p>
              ) : null}

              {!fixedProblem && candidates.length === 0 ? (
                <p className="rounded-[8px] border border-hairline bg-paper px-3 py-2 text-[13px] text-muted-text">
                  {unsolved.length === 0
                    ? "No unsolved problems here — nice work!"
                    : "All your unsolved problems already have an open help request."}
                </p>
              ) : null}

              {!fixedProblem && openRequested.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-medium text-ink">
                    Already requested
                  </span>
                  <ul className="flex flex-col gap-1.5">
                    {openRequested.map((p) => (
                      <li
                        key={p._id}
                        className="flex items-center justify-between gap-2 rounded-[8px] border border-hairline bg-paper px-3 py-2"
                      >
                        <span className="inline-flex min-w-0 items-center gap-2">
                          <span className="truncate text-[13px] font-medium text-ink">
                            {p.title}
                          </span>
                          {p.platform ? (
                            <PlatformTag platform={p.platform} />
                          ) : null}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={pending !== null}
                          onClick={() => handleWithdraw(p._id)}
                        >
                          {pending === `withdraw:${p._id}`
                            ? "Removing..."
                            : "Withdraw"}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={pending !== null}
                onClick={() => setStep(1)}
              >
                Back
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={pending !== null}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              {fixedOpen ? (
                <Button
                  type="button"
                  variant="destructive"
                  disabled={pending !== null}
                  onClick={() => handleWithdraw(fixedProblemId)}
                >
                  {pending === `withdraw:${fixedProblemId}`
                    ? "Removing..."
                    : "Withdraw request"}
                </Button>
              ) : fixedSolved ? null : (
                <Button
                  type="button"
                  disabled={!canSubmit || pending !== null}
                  onClick={handleSubmit}
                >
                  {pending === "submit" ? "Sending..." : "Yes, request help"}
                </Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
