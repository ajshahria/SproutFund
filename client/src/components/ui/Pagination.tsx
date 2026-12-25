import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const buttonClass =
  "inline-flex size-9 items-center justify-center rounded-lg text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40";

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  // First, last, and the current page with its neighbours.
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === totalPages || Math.abs(n - page) <= 1,
  );

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-1"
    >
      <button
        type="button"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={`${buttonClass} hover:bg-slate-200`}
      >
        <FiChevronLeft aria-hidden />
      </button>
      {pages.map((n, i) => (
        <span key={n} className="flex items-center gap-1">
          {i > 0 && n - pages[i - 1] > 1 && (
            <span aria-hidden className="w-4 text-center text-slate-500">
              …
            </span>
          )}
          <button
            type="button"
            aria-label={`Page ${n}`}
            aria-current={n === page ? "page" : undefined}
            onClick={() => onPageChange(n)}
            className={`${buttonClass} ${
              n === page ? "bg-primary text-white" : "hover:bg-slate-200"
            }`}
          >
            {n}
          </button>
        </span>
      ))}
      <button
        type="button"
        aria-label="Next page"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className={`${buttonClass} hover:bg-slate-200`}
      >
        <FiChevronRight aria-hidden />
      </button>
    </nav>
  );
}
