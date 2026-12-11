"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LifeBuoy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { HelpRequestDialog } from "@/components/help/HelpRequestDialog";
import { getHelpButtonState } from "@/lib/helpButton";
import { cn } from "@/lib/utils";

/**
 * Per-problem "Need help" button on /problems. Renders nothing for problems
 * already solved by me; opens the two-step help wizard otherwise.
 *
 * @param {{
 *   problem: { _id: string, title: string, platform?: string, solvedStudentIds?: string[] },
 *   solvedByMe?: boolean,
 *   myRequestStatus?: string | null,
 *   hasIdentity?: boolean,
 *   students?: Array<{ _id: string, name: string }>,
 *   initialStudentId?: string | null,
 *   helpMap?: Record<string, Record<string, string>>,
 * }} props
 */
export function HelpButton({
  problem,
  solvedByMe = false,
  myRequestStatus = null,
  hasIdentity = false,
  students = [],
  initialStudentId = null,
  helpMap = {},
}) {
  const router = useRouter();
  const [wizardOpen, setWizardOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const state = getHelpButtonState({ hasIdentity, solvedByMe, requestStatus: myRequestStatus });

  if (state === "hidden" && !wizardOpen) return null;

  const isWithdraw = state === "withdraw";

  async function handleWithdraw() {
    setPending(true);
    try {
      const res = await fetch(
        `/api/help-requests?problemId=${encodeURIComponent(problem._id)}`,
        { method: "DELETE" }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json.error || "Failed to withdraw help request");
        return;
      }
      toast.success("Help request removed");
      setWithdrawOpen(false);
      router.refresh();
    } catch {
      toast.error("Network error, please try again");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {state !== "hidden" ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            if (isWithdraw) {
              setWithdrawOpen(true);
            } else {
              setWizardOpen(true);
            }
          }}
          className={cn(
            "inline-flex items-center gap-1.5",
            isWithdraw && "border-late bg-late/15 hover:bg-late/25"
          )}
        >
          <LifeBuoy size={14} strokeWidth={1.75} aria-hidden="true" />
          {isWithdraw ? "Help requested" : "Need help"}
        </Button>
      ) : null}

      <HelpRequestDialog
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        students={students}
        initialStudentId={initialStudentId}
        problems={[problem]}
        solvedStudentIdsByProblem={{
          [problem._id]: problem.solvedStudentIds || [],
        }}
        helpMap={helpMap}
        fixedProblemId={problem._id}
      />

      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Withdraw help request?</DialogTitle>
            <DialogDescription>
              {`Remove your help request for "${problem.title}"? Admins will no longer see it.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setWithdrawOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" disabled={pending} onClick={handleWithdraw}>
              {pending ? "Removing..." : "Withdraw"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
