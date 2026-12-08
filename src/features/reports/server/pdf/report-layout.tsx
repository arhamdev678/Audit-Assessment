import "server-only";
import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { ATTRIBUTION, SITE } from "@/config/site";
import { styles } from "@/features/reports/server/pdf/theme";

type ReportDocumentProps = {
  title: string;
  /** Extra footer line, e.g. the estimates disclaimer on proposals. */
  footerNote?: string;
  children: ReactNode;
};

function ReportHeader() {
  return (
    <View style={styles.header} fixed>
      <Text style={styles.headerCompany}>{SITE.companyName}</Text>
      <Text style={styles.headerProduct}>
        {SITE.productName} — {SITE.tagline}
      </Text>
    </View>
  );
}

function ReportFooter({ note }: { note?: string }) {
  return (
    <View style={styles.footer} fixed>
      {note ? <Text>{note}</Text> : null}
      <Text>{ATTRIBUTION.footer}</Text>
      {/* A `render` Text must sit directly in the fixed View (not in a row) to show page numbers. */}
      <Text
        render={({ pageNumber, totalPages }) =>
          `${SITE.companyName} · ${SITE.contactEmail} · Page ${pageNumber} of ${totalPages}`
        }
      />
    </View>
  );
}

/** Shared branded A4 layout: navy/teal header, attribution footer with page numbers on every page. */
export function ReportDocument({ title, footerNote, children }: ReportDocumentProps) {
  return (
    <Document
      title={title}
      author={SITE.companyName}
      creator={SITE.productName}
      producer={SITE.productName}
    >
      <Page size="A4" style={styles.page} wrap>
        <ReportHeader />
        {children}
        <ReportFooter note={footerNote} />
      </Page>
    </Document>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text style={styles.sectionTitle} minPresenceAhead={40}>
      {children}
    </Text>
  );
}

export function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaKey}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

export function Bullet({ children }: { children: ReactNode }) {
  return (
    <View style={styles.bullet} wrap={false}>
      <Text style={styles.bulletDot}>•</Text>
      <Text style={styles.bulletText}>{children}</Text>
    </View>
  );
}
