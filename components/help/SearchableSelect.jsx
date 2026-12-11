"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { filterOptionsByQuery } from "@/lib/helpButton";

const INPUT_CLASS =
  "h-9 w-full rounded-[8px] border border-hairline bg-surface px-2.5 pr-8 text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-ink";

/**
 * Searchable single-select: a text input that filters a dropdown list.
 *
 * @param {{
 *   id: string,
 *   label: string,
 *   placeholder?: string,
 *   options: Array<{ value: string, label: string, searchText?: string }>,
 *   value: string,
 *   onChange: (value: string) => void,
 *   emptyText?: string,
 * }} props
 */
export function SearchableSelect({
  id,
  label,
  placeholder = "Search…",
  options = [],
  value = "",
  onChange,
  emptyText = "No matches",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(null);
  const containerRef = useRef(null);

  const selectedOption = options.find((o) => String(o.value) === String(value)) || null;
  const filtered = useMemo(
    () => filterOptionsByQuery(options, query || ""),
    [options, query]
  );

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setQuery(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  function handleInputChange(e) {
    const next = e.target.value;
    setQuery(next);
    setOpen(true);
    if (value && next !== selectedOption?.label) {
      onChange("");
    }
  }

  function handleSelect(option) {
    onChange(option.value);
    setQuery(null);
    setOpen(false);
  }

  function handleClear(e) {
    e.preventDefault();
    onChange("");
    setQuery("");
    setOpen(false);
  }

  const displayValue = query !== null ? query : selectedOption?.label || "";
  const showClear = Boolean(value || query);

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-[12px] font-medium text-ink"
      >
        {label}
      </label>
      <div ref={containerRef} className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-listbox`}
          autoComplete="off"
          placeholder={placeholder}
          value={displayValue}
          onFocus={(e) => {
            setOpen(true);
            if (query === null) setQuery(displayValue);
            e.target.select();
          }}
          onChange={handleInputChange}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              setQuery(null);
            }
          }}
          className={INPUT_CLASS}
        />
        {showClear ? (
          <button
            type="button"
            aria-label="Clear selection"
            onMouseDown={handleClear}
            className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-[4px] text-muted-text hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            <X size={14} strokeWidth={1.75} aria-hidden="true" />
          </button>
        ) : null}

        {open ? (
          <div
            id={`${id}-listbox`}
            role="listbox"
            className="absolute left-0 right-0 top-full z-10 mt-1 max-h-56 overflow-y-auto rounded-[8px] border border-hairline bg-surface py-1 shadow-md"
          >
            {filtered.length === 0 ? (
              <p className="px-3 py-2 text-[13px] text-muted-text">
                {emptyText}
              </p>
            ) : (
              filtered.map((option) => {
                const isSelected = String(option.value) === String(value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(option);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[13px] text-ink hover:bg-paper focus-visible:outline-none focus-visible:bg-paper",
                      isSelected && "bg-paper font-medium"
                    )}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected ? (
                      <Check size={14} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
