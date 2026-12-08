import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { SearchForm } from "@/components/ui/search-form";
import { LeadsTable } from "@/features/leads/components/leads-table";
import type { LeadFilters } from "@/features/leads/leads.schema";
import {
  LEAD_STATUS_LABELS,
  LEAD_STATUS_ORDER,
  type LeadListItem,
} from "@/features/leads/leads.types";
import type { Paginated } from "@/lib/api-types";
import { buildHref, cn, pluralize } from "@/lib/utils";

const LEADS_PATH = "/admin/leads";

type LeadsListViewProps = { result: Paginated<LeadListItem>; filters: LeadFilters };

function StatusTabs({ filters }: { filters: LeadFilters }) {
  const tabs = [
    { value: undefined, label: "All" },
    ...LEAD_STATUS_ORDER.map((status) => ({ value: status, label: LEAD_STATUS_LABELS[status] })),
  ];
  return (
    <nav aria-label="Filter by status" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-1 rounded-xl bg-slate-100 p-1">
        {tabs.map((tab) => {
          const isCurrent = filters.status === tab.value;
          return (
            <li key={tab.label}>
              <Link
                href={buildHref(LEADS_PATH, { status: tab.value, q: filters.q })}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "block rounded-lg px-3 py-1.5 text-sm font-medium",
                  isCurrent
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-700 hover:text-slate-900",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function LeadsListView({ result, filters }: LeadsListViewProps) {
  const hasFilters = Boolean(filters.status || filters.q);
  const firstItem = (result.page - 1) * result.pageSize + 1;
  const lastItem = firstItem + result.items.length - 1;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <StatusTabs filters={filters} />
        <SearchForm
          action={LEADS_PATH}
          id="lead-search"
          label="Search leads by name, email or business"
          placeholder="Search name, email or business"
          defaultValue={filters.q}
          hiddenFields={{ status: filters.status }}
          clearHref={buildHref(LEADS_PATH, { status: filters.status })}
        />
      </div>

      {result.items.length === 0 ? (
        hasFilters ? (
          <EmptyState
            title="No leads match these filters"
            description="Try another status or search term."
            action={
              <Link href={LEADS_PATH} className={buttonClasses({ variant: "secondary" })}>
                Clear filters
              </Link>
            }
          />
        ) : (
          <EmptyState
            title="No leads yet"
            description="Leads appear here when a visitor asks for a follow-up on their audit."
          />
        )
      ) : (
        <>
          <p className="text-sm text-slate-600" aria-live="polite">
            Showing {firstItem}–{lastItem} of {pluralize(result.total, "lead")}
          </p>
          <LeadsTable leads={result.items} />
          <Pagination
            label="Leads pages"
            page={result.page}
            totalPages={result.totalPages}
            hrefForPage={(page) =>
              buildHref(LEADS_PATH, { status: filters.status, q: filters.q, page })
            }
          />
        </>
      )}
    </div>
  );
}
