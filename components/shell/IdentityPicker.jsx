"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Returns up to 2 uppercase initials for an avatar circle.
 * @param {string} name
 */
function getInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Student identity picker persisted in the non-sensitive `"me"` cookie.
 * @param {{
 *   students: Array<{ _id: string, name: string }>,
 *   selectedStudentId: string | null,
 *   compact?: boolean
 * }} props
 */
export function IdentityPicker({
  students = [],
  selectedStudentId = null,
  compact = false,
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  const selected = students.find((s) => s._id === selectedStudentId) || null;
  const firstName = selected ? selected.name.split(/\s+/)[0] : null;

  useEffect(() => {
    if (!open) return;
    searchInputRef.current?.focus();

    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  async function chooseStudent(studentId) {
    setSaving(true);
    try {
      await fetch("/api/identity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId }),
      });
      setOpen(false);
      setQuery("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const filtered = students.filter((s) =>
    s.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "h-[34px] px-2.5 rounded-[8px] border border-hairline bg-surface inline-flex items-center gap-2 text-[13px] text-ink hover:bg-paper transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink",
          compact && "max-w-[160px]"
        )}
      >
        <span
          className="w-2 h-2 rounded-full bg-you-dot shrink-0"
          aria-hidden="true"
        />
        <span className="truncate font-medium">
          {selected ? (
            <>
              <span className="md:hidden">{firstName}</span>
              <span className="hidden md:inline">{selected.name}</span>
            </>
          ) : (
            <>
              <span className="md:hidden">Select name</span>
              <span className="hidden md:inline">Select your name</span>
            </>
          )}
        </span>
        <ChevronDown
          size={14}
          strokeWidth={1.75}
          className="text-muted-text shrink-0"
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Select your name"
          className="absolute right-0 mt-1.5 w-[320px] max-w-[calc(100vw-32px)] rounded-[10px] border border-hairline bg-surface shadow-[0_10px_30px_rgba(26,25,23,0.10)] z-50 overflow-hidden"
        >
          <div className="p-2 border-b border-hairline">
            <div className="relative flex items-center">
              <Search
                size={14}
                className="text-muted-text absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your name..."
                className="w-full h-[34px] pl-8 pr-2.5 rounded-[6px] border border-hairline bg-paper text-[13px] text-ink placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-ink"
              />
            </div>
          </div>

          <ul
            role="listbox"
            className="max-h-64 overflow-y-auto divide-y divide-hairline"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-4 text-center text-[13px] text-muted-text">
                No matching students
              </li>
            ) : (
              filtered.map((s) => {
                const isSelected = s._id === selectedStudentId;
                return (
                  <li key={s._id}>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => chooseStudent(s._id)}
                      className={cn(
                        "w-full px-3 py-2 flex items-center gap-2.5 text-left text-[13px] transition-colors duration-120 hover:bg-paper focus-visible:outline-none focus-visible:bg-paper",
                        isSelected && "bg-you-highlight/60 font-medium"
                      )}
                    >
                      <span className="w-6 h-6 rounded-full bg-tint text-ink text-[11px] font-medium flex items-center justify-center shrink-0">
                        {getInitials(s.name)}
                      </span>
                      <span className="truncate text-ink">{s.name}</span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>

          <div className="px-3 py-2 border-t border-hairline bg-paper flex items-center justify-between">
            <span className="text-[11px] text-muted-text">
              Highlights your row
            </span>
            <button
              type="button"
              disabled={saving || !selectedStudentId}
              onClick={() => chooseStudent(null)}
              className="text-[12px] font-medium text-muted-text hover:text-ink disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink rounded-[4px]"
            >
              Not me / clear
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
