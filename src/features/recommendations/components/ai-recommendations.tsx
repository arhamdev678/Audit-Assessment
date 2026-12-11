"use client";

import { Bot, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Toast } from "@/components/feedback/toast";
import { Badge } from "@/components/ui/badge";
import { ATTRIBUTION } from "@/config/site";
import { RecommendationCard } from "@/features/recommendations/components/recommendation-card";
import type { AiView, Priority } from "@/features/recommendations/recommendations.types";
import { apiRequest } from "@/lib/api-client";
import type { ApiFailure } from "@/lib/api-types";
import { isRetryable, messageForCode } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import { pluralize } from "@/lib/utils";

const PRIORITY_GROUPS = [
  {
    priority: "HIGH",
    title: "High priority",
    intro: "Fix these first: biggest impact on visitors.",
  },
  { priority: "MEDIUM", title: "Medium priority", intro: "Worth doing next." },
  { priority: "LOW", title: "Low priority", intro: "Polish when time allows." },
] as const satisfies readonly { priority: Priority; title: string; intro: string }[];

type AiRecommendationsProps = {
  auditId: string;
  initialAi: AiView;
  /** Finding id → title, to show which measured findings each suggestion is based on. */
  findingTitles: Record<string, string>;
  /** False when no device was measured: there is nothing for the AI to explain. */
  canGenerate: boolean;
};

type RequestError = ApiFailure["error"];

/**
 * AI section of the results page. Runs the AI step once on mount when it is still pending,
 * and offers a retry when it failed. Measured scores never depend on this component.
 */
export function AiRecommendations({
  auditId,
  initialAi,
  findingTitles,
  canGenerate,
}: AiRecommendationsProps) {
  const [ai, setAi] = useState<AiView>(initialAi);
  const [requestError, setRequestError] = useState<RequestError | null>(null);
  const [isQuotaToastOpen, setIsQuotaToastOpen] = useState(false);
  const hasStartedRef = useRef(false);
  const closeQuotaToast = useCallback(() => setIsQuotaToastOpen(false), []);

  const isGenerating = canGenerate && ai.status === "PENDING" && requestError === null;

  const generate = useCallback(async () => {
    const response = await apiRequest<AiView>(`/api/audits/${auditId}/recommendations`, {
      method: "POST",
    });
    if (response.ok) setAi(response.data);
    else setRequestError(response.error);
    // The AI provider's limit is used up: say so clearly. The server stops calling the
    // provider until its limit resets, so retrying here costs no extra AI request.
    const code = response.ok ? response.data.errorCode : response.error.code;
    if (code === "AI_QUOTA") setIsQuotaToastOpen(true);
  }, [auditId]);

  useEffect(() => {
    // The ref survives Strict Mode and hidden/visible cycles, so the model is called once.
    if (!canGenerate || ai.status !== "PENDING" || hasStartedRef.current) return;
    hasStartedRef.current = true;
    void generate();
  }, [ai.status, canGenerate, generate]);

  function handleRetry() {
    setRequestError(null);
    setAi((current) => ({ ...current, status: "PENDING" }));
    void generate();
  }

  const failure = requestError ?? (ai.status === "FAILED" ? failureFromAi(ai) : null);
  const liveMessage = isGenerating
    ? "Writing your recommendations…"
    : failure
      ? "Recommendations are not available."
      : ai.status === "SUCCESS"
        ? "Your recommendations are ready."
        : "";

  return (
    <section
      aria-labelledby="ai-recommendations"
      className="rounded-2xl border border-sky-200 bg-white p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="ai-recommendations"
            className="flex items-center gap-2 text-xl font-semibold text-slate-900"
          >
            <Sparkles aria-hidden="true" className="size-5 text-sky-700" />
            AI recommendations
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Plain-language fixes based only on the measured findings above.
          </p>
        </div>
        <Badge tone="info" icon={<Bot aria-hidden="true" className="size-3.5" />}>
          AI suggestion
        </Badge>
      </div>
      <p className="mt-3 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-900">{ATTRIBUTION.ai}</p>
      <p aria-live="polite" className="sr-only">
        {liveMessage}
      </p>

      <div className="mt-6">
        {!canGenerate ? (
          <EmptyState
            as="h3"
            title="No recommendations for this audit"
            description="Recommendations are written from measured results, and neither device could be measured. Run a new audit to try again."
          />
        ) : isGenerating ? (
          <LoadingState label="Writing your recommendations… this usually takes 10–30 seconds." />
        ) : failure ? (
          <ErrorState
            as="h3"
            title="Recommendations are not available"
            message={failure.message}
            onRetry={isRetryable(failure.code) ? handleRetry : undefined}
            retryLabel="Retry recommendations"
          />
        ) : (
          <RecommendationGroups ai={ai} findingTitles={findingTitles} />
        )}
      </div>
      {isQuotaToastOpen ? (
        <Toast
          title="AI limit reached"
          message="The AI limit is full right now. Please try again later. Your scores and PDF report are ready."
          onClose={closeQuotaToast}
        />
      ) : null}
    </section>
  );
}

function failureFromAi(ai: AiView): RequestError {
  const code = ai.errorCode ?? "AI_UNAVAILABLE";
  return { code, message: ai.errorMessage ?? messageForCode(code) };
}

function RecommendationGroups({
  ai,
  findingTitles,
}: {
  ai: AiView;
  findingTitles: Record<string, string>;
}) {
  if (ai.recommendations.length === 0) {
    return (
      <EmptyState
        as="h3"
        title="Nothing urgent to recommend"
        description="The AI did not find anything worth changing based on the measured results."
      />
    );
  }

  return (
    <div className="space-y-8">
      {ai.summary ? (
        <div className="rounded-xl bg-slate-50 p-4">
          <h3 className="text-sm font-semibold text-slate-900">Summary</h3>
          <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-slate-700">
            {ai.summary}
          </p>
        </div>
      ) : null}
      {PRIORITY_GROUPS.map((group) => {
        const items = ai.recommendations.filter((item) => item.priority === group.priority);
        if (items.length === 0) return null;
        return (
          <section key={group.priority} aria-labelledby={`ai-group-${group.priority}`}>
            <h3
              id={`ai-group-${group.priority}`}
              className="text-base font-semibold text-slate-900"
            >
              {group.title}{" "}
              <span className="text-sm font-normal text-slate-600">
                ({pluralize(items.length, "recommendation")})
              </span>
            </h3>
            <p className="text-sm text-slate-600">{group.intro}</p>
            <ul className="mt-3 grid items-start gap-3 lg:grid-cols-2">
              {items.map((item, index) => (
                <li key={`${item.title}-${index}`}>
                  <RecommendationCard
                    recommendation={item}
                    findingTitles={item.findingIds.flatMap((id) => findingTitles[id] ?? [])}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="text-xs text-slate-600">
        Generated {formatDateTime(ai.generatedAt)}
        {ai.model ? ` by ${ai.model}` : null}. Review before acting.
      </p>
    </div>
  );
}
