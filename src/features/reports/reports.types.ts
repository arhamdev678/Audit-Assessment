// Client-safe types for generated PDF files.

export type PdfFile = {
  /** e.g. "nexora-audit-example.com-2026-12-09.pdf" */
  filename: string;
  bytes: Uint8Array;
};
