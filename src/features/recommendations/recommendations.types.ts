// Client-safe view models for the AI step.
import type { z } from "zod";
import type {
  prioritySchema,
  recommendationSchema,
} from "@/features/recommendations/recommendations.schema";
import type { StepStatus } from "@/generated/prisma/enums";
import type { ErrorCode } from "@/lib/errors";

export type Priority = z.infer<typeof prioritySchema>;
export type Recommendation = z.infer<typeof recommendationSchema>;

/** AI section of an audit. Always rendered with the "AI suggestion" label, separate from scores. */
export type AiView = {
  status: StepStatus;
  errorCode: ErrorCode | null;
  errorMessage: string | null;
  summary: string | null;
  /** Grouped in the UI by priority: HIGH, MEDIUM, LOW. */
  recommendations: Recommendation[];
  model: string | null;
  generatedAt: string | null;
};
