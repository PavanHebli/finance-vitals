"use client";

import { useEffect } from "react";

// A labeled box for typing a dollar amount. An empty box means 0.
export function MoneyField({
  label,
  value,
  onChange,
  hint,
  prefix = "$",
  autoFocus,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  hint?: string;
  prefix?: string;
  autoFocus?: boolean;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <div className="flex items-center gap-2 input">
        {prefix && <span className="text-[var(--text-muted)]">{prefix}</span>}
        <input
          inputMode="decimal"
          autoFocus={autoFocus}
          className="w-full bg-transparent outline-none"
          value={value === 0 ? "" : String(value)}
          placeholder="0"
          onChange={(e) => {
            const parsed = parseFloat(e.target.value.replace(/[^0-9.]/g, ""));
            onChange(Number.isNaN(parsed) ? 0 : parsed);
          }}
        />
      </div>
      {hint && <span className="text-xs text-[var(--text-muted)]">{hint}</span>}
    </label>
  );
}

// A choice button that looks selected or not.
export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg border text-sm transition-colors ${
        selected
          ? "border-[var(--brand)] text-[var(--brand)] font-semibold bg-[color-mix(in_srgb,var(--brand)_10%,transparent)]"
          : "border-[var(--border)] text-[var(--text)] hover:bg-[var(--bg-2)]"
      }`}
    >
      {children}
    </button>
  );
}

// A centered dialog over a dimmed page. Closes on the backdrop or Escape.
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={title}
        className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[var(--bg)] border border-[var(--border)] p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-[var(--text-muted)] hover:text-[var(--text)] px-2">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
