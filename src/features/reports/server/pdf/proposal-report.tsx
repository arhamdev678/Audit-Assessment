import "server-only";
import { Text, View, type DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import { ATTRIBUTION } from "@/config/site";
import { DEVICE_LABELS } from "@/features/audit/audit.constants";
import type { Severity } from "@/features/audit/audit.types";
import type { ProposalView } from "@/features/proposals/proposals.types";
import {
  Bullet,
  MetaRow,
  ReportDocument,
  SectionTitle,
} from "@/features/reports/server/pdf/report-layout";
import { SEVERITY_COLORS, styles } from "@/features/reports/server/pdf/theme";
import { formatDate, formatMoney, NOT_AVAILABLE } from "@/lib/format";

/** Text up to this length (about a third of a page) is kept on one page with its heading. */
const KEEP_TOGETHER_MAX_CHARS = 1500;

const SEVERITY_LABELS = {
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
  INFO: "Info",
} as const satisfies Record<Severity, string>;

const ESTIMATE = "Estimate";

function weeksLabel(weeks: number | null): string {
  if (weeks === null) return NOT_AVAILABLE;
  return `${weeks} ${weeks === 1 ? "week" : "weeks"} (${ESTIMATE})`;
}

function PreparedFor({ lead }: { lead: ProposalView["lead"] }) {
  const lines = [lead.name, lead.businessName, lead.email].filter(
    (line): line is string => typeof line === "string" && line.trim() !== "",
  );
  return <MetaRow label="Prepared for" value={lines.join("\n")} />;
}

function ServicesTable({ proposal }: { proposal: ProposalView }) {
  const items = [...proposal.items].sort((a, b) => a.position - b.position);
  return (
    <View style={styles.table}>
      <View style={styles.tableHeader}>
        <Text style={styles.cellWide}>Service</Text>
        <Text style={styles.cell}>Estimated time</Text>
        <Text style={styles.cellRight}>Price ({ESTIMATE})</Text>
      </View>
      {items.map((item) => (
        <View key={item.id} style={styles.tableRow} wrap={false}>
          <View style={styles.cellWide}>
            <Text style={styles.bold}>{item.service}</Text>
            {item.description ? <Text style={styles.muted}>{item.description}</Text> : null}
            {item.deliverables.map((deliverable) => (
              <Bullet key={deliverable}>{deliverable}</Bullet>
            ))}
          </View>
          <Text style={styles.cell}>{weeksLabel(item.estimatedWeeks)}</Text>
          <Text style={styles.cellRight}>{formatMoney(item.priceCents, proposal.currency)}</Text>
        </View>
      ))}
      <View style={styles.tableRow} wrap={false}>
        <Text style={[styles.cellWide, styles.bold]}>Estimated total</Text>
        <Text style={styles.cell} />
        <Text style={[styles.cellRight, styles.bold]}>
          {formatMoney(proposal.totalCents, proposal.currency)}
        </Text>
      </View>
    </View>
  );
}

/** Branded proposal: every price and timeline is labelled as an estimate. */
function ProposalReport({ proposal }: { proposal: ProposalView }) {
  const issuedAt = proposal.sentAt ?? proposal.updatedAt;

  return (
    <ReportDocument title={proposal.title} footerNote={ATTRIBUTION.estimates}>
      <Text style={styles.title}>{proposal.title}</Text>
      <Text style={styles.subtitle}>Service proposal</Text>
      <PreparedFor lead={proposal.lead} />
      <MetaRow label="Date" value={formatDate(issuedAt)} />
      <MetaRow label="Valid until" value={formatDate(proposal.validUntil)} />
      {proposal.audit ? <MetaRow label="Based on audit of" value={proposal.audit.url} /> : null}

      {proposal.summary ? (
        <View>
          <SectionTitle>Summary</SectionTitle>
          <Text style={styles.paragraph}>{proposal.summary}</Text>
        </View>
      ) : null}

      {proposal.objectives.length > 0 ? (
        <View>
          <SectionTitle>Objectives</SectionTitle>
          {proposal.objectives.map((objective) => (
            <Bullet key={objective}>{objective}</Bullet>
          ))}
        </View>
      ) : null}

      {proposal.selectedFindings.length > 0 ? (
        <View>
          <SectionTitle>Findings addressed</SectionTitle>
          <Text style={[styles.label, { marginBottom: 4 }]}>{ATTRIBUTION.measured}</Text>
          {proposal.selectedFindings.map((finding) => (
            <Bullet key={`${finding.device}:${finding.id}`}>
              <Text style={{ color: SEVERITY_COLORS[finding.severity] }}>
                [{SEVERITY_LABELS[finding.severity]}]
              </Text>{" "}
              {finding.title} ({DEVICE_LABELS[finding.device]})
            </Bullet>
          ))}
        </View>
      ) : null}

      <SectionTitle>Proposed services</SectionTitle>
      {proposal.items.length === 0 ? (
        <Text style={styles.muted}>No services have been added to this proposal yet.</Text>
      ) : (
        <ServicesTable proposal={proposal} />
      )}

      <View wrap={false}>
        <SectionTitle>Timeline</SectionTitle>
        <Text style={styles.paragraph}>
          {proposal.timelineEstimate ? `${proposal.timelineEstimate} (${ESTIMATE})` : NOT_AVAILABLE}
        </Text>
      </View>

      {proposal.assumptions ? (
        // Short text moves to the next page as one block, so the heading is never left alone at a page end.
        <View wrap={proposal.assumptions.length > KEEP_TOGETHER_MAX_CHARS}>
          <SectionTitle>Assumptions</SectionTitle>
          <Text style={styles.paragraph}>{proposal.assumptions}</Text>
        </View>
      ) : null}
    </ReportDocument>
  );
}

/** The proposal as a document element, ready for `renderToBuffer`. */
export function proposalReportDocument(proposal: ProposalView): ReactElement<DocumentProps> {
  return <ProposalReport proposal={proposal} />;
}
