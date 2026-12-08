import { DownloadButton } from "@/components/ui/download-button";

type DownloadReportButtonProps = {
  auditId: string;
  hostname: string;
  /** No measured data → nothing to put in a report, so the button is disabled. */
  hasMeasuredData: boolean;
};

export function DownloadReportButton({
  auditId,
  hostname,
  hasMeasuredData,
}: DownloadReportButtonProps) {
  const hintId = `report-hint-${auditId}`;
  return (
    <div className="space-y-1">
      <DownloadButton
        url={`/api/audits/${auditId}/report`}
        label="Download PDF report"
        pendingLabel="Preparing PDF…"
        errorMessage="PDF could not be created. Try again."
        fallbackFilename={`nexora-audit-${hostname}.pdf`}
        variant="primary"
        disabled={!hasMeasuredData}
        describedBy={hasMeasuredData ? undefined : hintId}
      />
      {hasMeasuredData ? null : (
        <p id={hintId} className="text-xs text-slate-600">
          A report needs at least one measured result.
        </p>
      )}
    </div>
  );
}
