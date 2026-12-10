import "server-only";
import { StyleSheet } from "@react-pdf/renderer";
import { SCORE_BANDS } from "@/features/audit/audit.constants";
import type { Severity } from "@/features/audit/audit.types";
import type { Priority } from "@/features/recommendations/recommendations.types";

/** Brand palette. Status is never shown by colour alone: every coloured value also has text. */
export const COLORS = {
  navy: "#0E1B3D",
  /** Antique gold: rules and accents (brand-gold on screen). */
  gold: "#A07B2C",
  /** Calm blue for LOW severity, distinct from the gold accents and the amber "average" colour. */
  low: "#2B4C8C",
  text: "#1F2933",
  muted: "#52606D",
  border: "#E8DCC0",
  surface: "#F7F2E6",
  white: "#FFFFFF",
  good: "#0B7A4B",
  average: "#A15C07",
  poor: "#B42318",
} as const;

/** Built-in PDF fonts: no network font fetching at render time. */
export const FONTS = { regular: "Helvetica", bold: "Helvetica-Bold" } as const;

export const SEVERITY_COLORS = {
  HIGH: COLORS.poor,
  MEDIUM: COLORS.average,
  LOW: COLORS.low,
  INFO: COLORS.muted,
} as const satisfies Record<Severity, string>;

export const PRIORITY_COLORS = {
  HIGH: COLORS.poor,
  MEDIUM: COLORS.average,
  LOW: COLORS.low,
} as const satisfies Record<Priority, string>;

/** Colour for a 0–100 score; neutral when the score is not available. */
export function scoreColor(score: number | null): string {
  if (score === null) return COLORS.muted;
  if (score >= SCORE_BANDS.goodFrom) return COLORS.good;
  if (score >= SCORE_BANDS.averageFrom) return COLORS.average;
  return COLORS.poor;
}

export const styles = StyleSheet.create({
  // No lineHeight anywhere: in react-pdf an inherited lineHeight inflates rows and stops the
  // footer's dynamic page-number text from being drawn.
  page: {
    paddingTop: 92,
    paddingBottom: 80,
    paddingHorizontal: 40,
    fontFamily: FONTS.regular,
    fontSize: 10,
    color: COLORS.text,
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingVertical: 16,
    paddingHorizontal: 40,
    backgroundColor: COLORS.navy,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.gold,
    color: COLORS.white,
  },
  headerCompany: { fontFamily: FONTS.bold, fontSize: 14 },
  headerProduct: { fontSize: 9, color: "#C7D7E5", marginTop: 2 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    fontSize: 7.5,
    color: COLORS.muted,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 20,
    color: COLORS.navy,
    marginBottom: 6,
  },
  subtitle: { fontSize: 11, color: COLORS.muted, marginBottom: 12 },
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.navy,
    marginTop: 18,
    marginBottom: 6,
    paddingBottom: 3,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.gold,
  },
  subheading: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.navy,
    marginTop: 10,
    marginBottom: 4,
  },
  paragraph: { marginBottom: 6 },
  muted: { color: COLORS.muted },
  bold: { fontFamily: FONTS.bold },
  label: {
    alignSelf: "flex-start",
    fontSize: 8,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 3,
    backgroundColor: COLORS.surface,
    color: COLORS.navy,
    marginBottom: 6,
  },
  metaRow: { flexDirection: "row", marginBottom: 2 },
  metaKey: { width: 110, color: COLORS.muted },
  metaValue: { flex: 1 },
  table: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 3, marginBottom: 6 },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    fontFamily: FONTS.bold,
    color: COLORS.navy,
  },
  tableRow: { flexDirection: "row", borderTopWidth: 1, borderTopColor: COLORS.border },
  cell: { flex: 1, paddingVertical: 4, paddingHorizontal: 6 },
  cellWide: { flex: 2.4, paddingVertical: 4, paddingHorizontal: 6 },
  cellRight: { flex: 1, paddingVertical: 4, paddingHorizontal: 6, textAlign: "right" },
  card: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 3,
    borderRadius: 3,
    padding: 8,
    marginBottom: 6,
  },
  cardTitle: { fontFamily: FONTS.bold, fontSize: 10.5, marginBottom: 2 },
  bullet: { flexDirection: "row", marginBottom: 2 },
  bulletDot: { width: 10 },
  bulletText: { flex: 1 },
  notice: { backgroundColor: COLORS.surface, padding: 8, borderRadius: 3, marginBottom: 6 },
});
