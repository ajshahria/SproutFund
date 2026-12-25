import type { ReactNode } from "react";

export interface FieldProps {
  label: string;
  error?: string;
}

/** Shared look for Input, Select and Textarea. */
export function controlStyles(error?: string) {
  return `w-full rounded-lg border bg-white px-3 text-base text-slate-800 placeholder:text-slate-500 focus:outline-2 focus:outline-primary disabled:bg-slate-100 disabled:text-slate-500 sm:text-sm ${
    error ? "border-red-600" : "border-slate-300"
  }`;
}

export function Field({
  id,
  label,
  error,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
