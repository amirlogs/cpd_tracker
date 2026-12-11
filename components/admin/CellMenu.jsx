"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusCell } from "@/components/standings/StatusCell";

/**
 * Admin-only cell wrapper that opens a small override menu on click.
 */
export function CellMenu({ studentId, problemId, cell, onOverride, helpRequested = false, onRemoveHelp }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            <StatusCell status={cell.status} manual={cell.manual} helpRequested={helpRequested} />
          </button>
        }
      />
      <DropdownMenuContent align="center">
        {helpRequested && onRemoveHelp ? (
          <DropdownMenuItem
            className="text-danger"
            onClick={() => onRemoveHelp(studentId, problemId)}
          >
            Remove help request
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem
          onClick={() => onOverride(studentId, problemId, "solved")}
        >
          Mark solved
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onOverride(studentId, problemId, "unsolved")}
        >
          Mark unsolved
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onOverride(studentId, problemId, "clear")}
        >
          Clear override
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
