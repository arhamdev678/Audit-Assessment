"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Button, type ButtonVariant } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { filenameFromContentDisposition } from "@/lib/utils";

type DownloadButtonProps = {
  /** Endpoint that returns the file, or the JSON error envelope on failure. */
  url: string;
  label: string;
  pendingLabel: string;
  errorMessage: string;
  fallbackFilename: string;
  disabled?: boolean;
  variant?: ButtonVariant;
  /** For `aria-describedby` hints next to the button (e.g. why it is disabled). */
  describedBy?: string;
};

type DownloadStatus = "idle" | "pending" | "success" | "error";

const PDF_CONTENT_TYPE = "application/pdf";

function saveBlob(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

/** Fetches a generated file and saves it, with pending, success and inline error states. */
export function DownloadButton({
  url,
  label,
  pendingLabel,
  errorMessage,
  fallbackFilename,
  disabled = false,
  variant = "secondary",
  describedBy,
}: DownloadButtonProps) {
  const [status, setStatus] = useState<DownloadStatus>("idle");
  const errorId = `${fallbackFilename.replace(/\W+/g, "-")}-download-error`;

  async function handleDownload() {
    setStatus("pending");
    try {
      const response = await fetch(url, { headers: { Accept: PDF_CONTENT_TYPE } });
      const contentType = response.headers.get("Content-Type") ?? "";
      if (!response.ok || !contentType.includes(PDF_CONTENT_TYPE)) {
        setStatus("error");
        return;
      }
      const blob = await response.blob();
      const filename =
        filenameFromContentDisposition(response.headers.get("Content-Disposition")) ??
        fallbackFilename;
      saveBlob(blob, filename);
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  const isPending = status === "pending";
  const ariaDescribedBy =
    [describedBy, status === "error" ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <Button
        variant={variant}
        onClick={handleDownload}
        isLoading={isPending}
        disabled={disabled}
        aria-describedby={ariaDescribedBy}
      >
        {isPending ? null : <Download aria-hidden="true" className="size-4" />}
        {isPending ? pendingLabel : label}
      </Button>
      <p aria-live="polite" className="sr-only">
        {isPending ? pendingLabel : status === "success" ? "Your download has started." : ""}
      </p>
      {status === "error" ? (
        <div role="alert">
          <FieldError id={errorId} message={errorMessage} />
        </div>
      ) : null}
    </div>
  );
}
