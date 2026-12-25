import type { ReactNode } from "react";

interface SliderButtonProps {
  label: string;
  onClick: () => void;
  children: ReactNode;
}

export function SliderButton({ label, onClick, children }: SliderButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {children}
    </button>
  );
}
