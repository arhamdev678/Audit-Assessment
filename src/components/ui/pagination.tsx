import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

type PaginationProps = {
  page: number;
  totalPages: number;
  /** Builds the link for a page number (keeps the current filters). */
  hrefForPage: (page: number) => string;
  label?: string;
};

/** Previous / next links with "Page X of Y". Renders nothing for a single page. */
export function Pagination({
  page,
  totalPages,
  hrefForPage,
  label = "Pagination",
}: PaginationProps) {
  if (totalPages <= 1) return null;
  const hasPrevious = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav aria-label={label} className="flex items-center justify-between gap-3 pt-4">
      {hasPrevious ? (
        <Link
          href={hrefForPage(page - 1)}
          className={buttonClasses({ variant: "secondary", size: "sm" })}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          Previous
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
      <p className="text-sm text-slate-600">
        Page {page} of {totalPages}
      </p>
      {hasNext ? (
        <Link
          href={hrefForPage(page + 1)}
          className={buttonClasses({ variant: "secondary", size: "sm" })}
        >
          Next
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
    </nav>
  );
}
