import "server-only";
import { Text, View, type DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import { ATTRIBUTION } from "@/config/site";
import { CATEGORY_LABELS, DEVICE_LABELS } from "@/features/audit/audit.constants";
import type {
  AuditStatus,
  AuditView,
  CategoryScores,
  CoreMetrics,
  DeviceResultView,
  Severity,
} from "@/features/audit/audit.types";
import type { Priority, Recommendation } from "@/features/recommendations/recommendations.types";
import {
  Bullet,
  MetaRow,
  ReportDocument,
  SectionTitle,
} from "@/features/reports/server/pdf/report-layout";
import {
  PRIORITY_COLORS,
  SEVERITY_COLORS,
  scoreColor,
  styles,
} from "@/features/reports/server/pdf/theme";
import { formatCls, formatDateTime, formatMs, formatScore, NOT_AVAILABLE } from "@/lib/format";

/** Enough to be useful on paper without turning the report into the raw Lighthouse dump. */
const KEY_FINDINGS_PER_DEVICE = 8;
const MAX_FINDING_DESCRIPTION_LENGTH = 220;

const STATUS_LABELS = {
  PENDING: "In progress — results are not complete yet",
  COMPLETED: "Complete — mobile and desktop were both measured",
  PARTIAL: "Partial — one device could not be measured",
  FAILED: "Failed — no device could be measured",
} as const satisfies Record<AuditStatus, string>;

const SEVERITY_LABELS = {
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
  INFO: "Info",
} as const satisfies Record<Severity, string>;

const PRIORITY_ORDER = ["HIGH", "MEDIUM", "LOW"] as const satisfies readonly Priority[];
const PRIORITY_HEADINGS = {
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
} as const satisfies Record<Priority, string>;

const SCORE_ROWS = [
  { key: "performance", label: CATEGORY_LABELS.performance },
  { key: "accessibility", label: CATEGORY_LABELS.accessibility },
  { key: "bestPractices", label: CATEGORY_LABELS["best-practices"] },
  { key: "seo", label: CATEGORY_LABELS.seo },
] as const satisfies readonly { key: keyof CategoryScores; label: string }[];

const METRIC_ROWS = [
  { key: "firstContentfulPaintMs", label: "First Contentful Paint", format: formatMs },
  { key: "largestContentfulPaintMs", label: "Largest Contentful Paint", format: formatMs },
  { key: "totalBlockingTimeMs", label: "Total Blocking Time", format: formatMs },
  { key: "speedIndexMs", label: "Speed Index", format: formatMs },
  { key: "cumulativeLayoutShift", label: "Cumulative Layout Shift", format: formatCls },
] as const satisfies readonly {
  key: keyof CoreMetrics;
  label: string;
  format: (value: number | null) => string;
}[];

function shorten(text: string): string {
  return text.length > MAX_FINDING_DESCRIPTION_LENGTH
    ? `${text.slice(0, MAX_FINDING_DESCRIPTION_LENGTH - 1).trimEnd()}…`
    : text;
}

function ScoresTable({ results }: { results: DeviceResultView[] }) {
  return (
    <View style={styles.table} wrap={false}>
      <View style={styles.tableHeader}>
        <Text style={styles.cellWide}>Category (0–100)</Text>
        {results.map((result) => (
          <Text key={result.device} style={styles.cellRight}>
            {DEVICE_LABELS[result.device]}
          </Text>
        ))}
      </View>
      {SCORE_ROWS.map((row) => (
        <View key={row.key} style={styles.tableRow}>
          <Text style={styles.cellWide}>{row.label}</Text>
          {results.map((result) => {
            const score = result.scores[row.key];
            return (
              <Text key={result.device} style={[styles.cellRight, { color: scoreColor(score) }]}>
                {formatScore(score)}
              </Text>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function MetricsTable({ results }: { results: DeviceResultView[] }) {
  return (
    <View style={styles.table} wrap={false}>
      <View style={styles.tableHeader}>
        <Text style={styles.cellWide}>Metric (lab data)</Text>
        {results.map((result) => (
          <Text key={result.device} style={styles.cellRight}>
            {DEVICE_LABELS[result.device]}
          </Text>
        ))}
      </View>
      {METRIC_ROWS.map((row) => (
        <View key={row.key} style={styles.tableRow}>
          <Text style={styles.cellWide}>{row.label}</Text>
          {results.map((result) => (
            <Text key={result.device} style={styles.cellRight}>
              {row.format(result.metrics[row.key])}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

function UnavailableDevices({ results }: { results: DeviceResultView[] }) {
  const unavailable = results.filter((result) => result.status !== "SUCCESS");
  if (unavailable.length === 0) return null;
  return (
    <View style={styles.notice}>
      {unavailable.map((result) => (
        <Text key={result.device}>
          <Text style={styles.bold}>{DEVICE_LABELS[result.device]}: </Text>
          {NOT_AVAILABLE}
          {result.errorMessage ? ` — ${result.errorMessage}` : ""}
        </Text>
      ))}
    </View>
  );
}

function DeviceFindings({ result }: { result: DeviceResultView }) {
  const label = DEVICE_LABELS[result.device];
  if (result.status !== "SUCCESS") {
    return (
      <View>
        <Text style={styles.subheading}>{label}</Text>
        <Text style={styles.muted}>{NOT_AVAILABLE} — this device could not be measured.</Text>
      </View>
    );
  }

  const findings = result.findings.slice(0, KEY_FINDINGS_PER_DEVICE);
  return (
    <View>
      <Text style={styles.subheading} minPresenceAhead={40}>
        {label} — {findings.length} of {result.findings.length} findings
      </Text>
      {findings.length === 0 ? (
        <Text style={styles.muted}>No failing checks were reported for this device.</Text>
      ) : (
        findings.map((finding) => (
          <View
            key={finding.id}
            style={[styles.card, { borderLeftColor: SEVERITY_COLORS[finding.severity] }]}
            wrap={false}
          >
            <Text style={styles.cardTitle}>
              <Text style={{ color: SEVERITY_COLORS[finding.severity] }}>
                [{SEVERITY_LABELS[finding.severity]}]
              </Text>{" "}
              {finding.title}
              {finding.displayValue ? ` — ${finding.displayValue}` : ""}
            </Text>
            {finding.description ? (
              <Text style={styles.muted}>{shorten(finding.description)}</Text>
            ) : null}
          </View>
        ))
      )}
    </View>
  );
}

function RecommendationCard({
  recommendation,
  findingTitles,
}: {
  recommendation: Recommendation;
  findingTitles: Map<string, string>;
}) {
  const basedOn = recommendation.findingIds.map((id) => findingTitles.get(id) ?? id).join("; ");
  return (
    <View
      style={[styles.card, { borderLeftColor: PRIORITY_COLORS[recommendation.priority] }]}
      wrap={false}
    >
      <Text style={styles.cardTitle}>{recommendation.title}</Text>
      <Text style={styles.paragraph}>{recommendation.action}</Text>
      <Text>
        <Text style={styles.bold}>Why: </Text>
        {recommendation.reason}
      </Text>
      <Text>
        <Text style={styles.bold}>Possible business benefit: </Text>
        {recommendation.businessBenefit}
      </Text>
      <Text style={[styles.muted, { marginTop: 3, fontSize: 8.5 }]}>Based on: {basedOn}</Text>
    </View>
  );
}

function AiSection({ audit }: { audit: AuditView }) {
  const { ai } = audit;
  const findingTitles = new Map(
    audit.results.flatMap((result) =>
      result.findings.map((finding) => [finding.id, finding.title] as const),
    ),
  );

  return (
    <View>
      <SectionTitle>AI recommendations</SectionTitle>
      <Text style={styles.label}>{ATTRIBUTION.ai}</Text>
      {ai.status !== "SUCCESS" ? (
        <Text style={styles.muted}>AI recommendations were not available for this audit.</Text>
      ) : (
        <View>
          {ai.summary ? <Text style={styles.paragraph}>{ai.summary}</Text> : null}
          {ai.recommendations.length === 0 ? (
            <Text style={styles.muted}>
              No recommendations were needed for the measured results.
            </Text>
          ) : null}
          {PRIORITY_ORDER.map((priority) => {
            const group = ai.recommendations.filter((item) => item.priority === priority);
            if (group.length === 0) return null;
            return (
              <View key={priority}>
                <Text
                  style={[styles.subheading, { color: PRIORITY_COLORS[priority] }]}
                  minPresenceAhead={60}
                >
                  {PRIORITY_HEADINGS[priority]}
                </Text>
                {group.map((recommendation) => (
                  <RecommendationCard
                    key={recommendation.title}
                    recommendation={recommendation}
                    findingTitles={findingTitles}
                  />
                ))}
              </View>
            );
          })}
          {ai.model ? (
            <Text style={[styles.muted, { fontSize: 8.5 }]}>
              Generated {formatDateTime(ai.generatedAt)} with {ai.model}.
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}

/** Branded audit report: measured data first, AI suggestions in their own labelled section. */
function AuditReport({ audit }: { audit: AuditView }) {
  const source = audit.sourceVersion
    ? `Source: Google PageSpeed Insights (Lighthouse v${audit.sourceVersion})`
    : "Source: Google PageSpeed Insights (Lighthouse)";

  return (
    <ReportDocument title={`Website audit — ${audit.hostname}`}>
      <Text style={styles.title}>Website Performance Audit</Text>
      <Text style={styles.subtitle}>{audit.url}</Text>
      <MetaRow label="Audit date" value={formatDateTime(audit.createdAt)} />
      <MetaRow label="Overall status" value={STATUS_LABELS[audit.status]} />

      <SectionTitle>Scores by device</SectionTitle>
      <Text style={styles.label}>{ATTRIBUTION.measured}</Text>
      <ScoresTable results={audit.results} />
      <UnavailableDevices results={audit.results} />

      <SectionTitle>Core metrics</SectionTitle>
      <MetricsTable results={audit.results} />

      <SectionTitle>Key findings</SectionTitle>
      <Text style={[styles.muted, styles.paragraph]}>
        The most important checks that did not fully pass, highest severity first.
      </Text>
      {audit.results.map((result) => (
        <DeviceFindings key={result.device} result={result} />
      ))}

      <AiSection audit={audit} />

      <SectionTitle>About this report</SectionTitle>
      <Bullet>{source}</Bullet>
      <Bullet>{ATTRIBUTION.changesOverTime}</Bullet>
      <Bullet>
        Scores shown as &quot;{NOT_AVAILABLE}&quot; were not returned by Google PageSpeed Insights;
        they are never estimated.
      </Bullet>
    </ReportDocument>
  );
}

/** The audit report as a document element, ready for `renderToBuffer`. */
export function auditReportDocument(audit: AuditView): ReactElement<DocumentProps> {
  return <AuditReport audit={audit} />;
}
