import { ExternalLink, Info } from "lucide-react";
import type { ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { ATTRIBUTION } from "@/config/site";
import { DEVICE_LABELS } from "@/features/audit/audit.constants";
import type { AuditView } from "@/features/audit/audit.types";
import { AuditStatusBadge } from "@/features/audit/components/audit-status-badge";
import { failureReason } from "@/features/audit/components/audit-view-utils";
import { DeviceResultPanel } from "@/features/audit/components/device-result-panel";
import { DeviceTabs } from "@/features/audit/components/device-tabs";
import { formatDateTime } from "@/lib/format";
import { isHttpUrl } from "@/lib/utils";

type AuditReportProps = {
  audit: AuditView;
  /** Download button (reports feature). */
  actions: ReactNode;
  /** AI recommendations (recommendations feature). */
  aiSection: ReactNode;
  /** Follow-up request form (leads feature). */
  followUp: ReactNode;
};

function StatusNotice({ audit }: { audit: AuditView }) {
  const failed = audit.results.filter((result) => result.status === "FAILED");
  if (audit.status === "PARTIAL" && failed.length > 0) {
    return (
      <Alert variant="warning" title="Some results are missing">
        {failed.map((result) => (
          <span key={result.device} className="block">
            {DEVICE_LABELS[result.device]} test failed: {failureReason(result)}
          </span>
        ))}
        <span className="mt-1 block">Everything that was measured is shown below.</span>
      </Alert>
    );
  }
  if (audit.status === "FAILED") {
    return (
      <Alert variant="error" title="We couldn't measure this website">
        Neither the mobile nor the desktop test finished. Check the address and run a new audit from
        the home page.
      </Alert>
    );
  }
  if (audit.status === "PENDING") {
    return (
      <Alert variant="info" title="This audit is still running">
        Refresh the page in a minute to see the results.
      </Alert>
    );
  }
  return null;
}

/** Public results page body. Measured data and AI suggestions are separate, labelled sections. */
export function AuditReport({ audit, actions, aiSection, followUp }: AuditReportProps) {
  const firstMeasured = audit.results.find((result) => result.status === "SUCCESS");
  const tabs = audit.results.map((result) => ({
    id: result.device,
    label: DEVICE_LABELS[result.device],
    note: result.status === "FAILED" ? "Not available" : undefined,
    panel: <DeviceResultPanel result={result} />,
  }));

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-brand-ivory-dark bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <AuditStatusBadge status={audit.status} />
              <span className="text-sm text-slate-600">
                Audited <time dateTime={audit.createdAt}>{formatDateTime(audit.createdAt)}</time>
              </span>
            </div>
            <p className="mt-4 text-xs font-semibold tracking-[0.2em] text-brand-gold-dark uppercase">
              Website audit
            </p>
            <h1 className="mt-1 text-3xl font-semibold break-words text-brand-navy sm:text-4xl">
              {audit.hostname}
            </h1>
            {isHttpUrl(audit.url) ? (
              <a
                href={audit.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="mt-1 inline-flex max-w-full items-center gap-1.5 text-sm break-all text-brand-gold-dark underline underline-offset-2"
              >
                {audit.url}
                <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : (
              <p className="mt-1 text-sm break-all text-slate-600">{audit.url}</p>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2 md:justify-end">
            {actions}
            <a
              href="#follow-up"
              className="inline-flex min-h-10 items-center rounded-lg border border-brand-ivory-dark px-4 text-sm font-medium text-brand-gold-dark hover:bg-brand-ivory"
            >
              Get expert help with the fixes
            </a>
          </div>
        </div>
      </header>
      <StatusNotice audit={audit} />

      <section
        aria-labelledby="measured-results"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="mb-4">
          <h2 id="measured-results" className="text-xl font-semibold text-slate-900">
            Measured results
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Exact values from Google PageSpeed Insights. Switch between mobile and desktop.
          </p>
        </div>
        <DeviceTabs label="Choose a device" tabs={tabs} defaultTabId={firstMeasured?.device} />
      </section>

      {aiSection}

      <section id="follow-up" aria-labelledby="follow-up-title">
        {followUp}
      </section>

      <footer className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600">
        <Info aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
        <div className="space-y-1">
          <p>{ATTRIBUTION.changesOverTime}</p>
          <p>
            {ATTRIBUTION.footer}
            {audit.sourceVersion ? ` Lighthouse version ${audit.sourceVersion}.` : null}
          </p>
        </div>
      </footer>
    </div>
  );
}
