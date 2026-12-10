import { Alert } from "@/components/ui/alert";
import { DEVICE_LABELS } from "@/features/audit/audit.constants";
import type { DeviceResultView } from "@/features/audit/audit.types";
import { failureReason } from "@/features/audit/components/audit-view-utils";
import { FindingsList } from "@/features/audit/components/findings-list";
import { MeasuredBadge } from "@/features/audit/components/measured-badge";
import { MetricsGrid } from "@/features/audit/components/metrics-grid";
import { ScoreGauge } from "@/features/audit/components/score-gauge";

/** Everything measured for one device: scores, core metrics and findings. */
export function DeviceResultPanel({ result }: { result: DeviceResultView }) {
  const deviceLabel = DEVICE_LABELS[result.device];
  const isFailed = result.status === "FAILED";
  const isPending = result.status === "PENDING";

  return (
    <div className="space-y-6">
      {isFailed ? (
        <Alert variant="warning" title={`${deviceLabel} results are not available`}>
          {failureReason(result)} Scores below show &ldquo;Not available&rdquo; instead of a guess.
        </Alert>
      ) : null}
      {isPending ? (
        <Alert variant="info" title={`${deviceLabel} test is still running`}>
          Refresh this page in a minute to see the results.
        </Alert>
      ) : null}
      {result.status === "SUCCESS" ? (
        <MeasuredBadge measuredAt={result.fetchedAt} deviceLabel={deviceLabel} />
      ) : null}

      <section aria-label={`${deviceLabel} category scores`}>
        <h3 className="mb-3 text-base font-semibold text-slate-900">Scores</h3>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <ScoreGauge label="Performance" score={result.scores.performance} />
          <ScoreGauge label="Accessibility" score={result.scores.accessibility} />
          <ScoreGauge label="Best practices" score={result.scores.bestPractices} />
          <ScoreGauge label="SEO" score={result.scores.seo} />
        </div>
        <p className="mt-3 text-xs text-slate-600">
          Score bands: 90–100 Good · 50–89 Needs work · 0–49 Poor.
        </p>
      </section>

      <section aria-label={`${deviceLabel} speed metrics`}>
        <h3 className="mb-3 text-base font-semibold text-slate-900">Core speed metrics</h3>
        <MetricsGrid metrics={result.metrics} />
      </section>

      {result.status === "SUCCESS" ? (
        <section aria-label={`${deviceLabel} issues found`}>
          <h3 className="mb-3 text-base font-semibold text-slate-900">Issues found</h3>
          <FindingsList findings={result.findings} deviceLabel={deviceLabel} />
        </section>
      ) : null}
    </div>
  );
}
