import "server-only";
import type { Recommendation } from "@/features/recommendations/recommendations.types";
import { prisma } from "@/lib/db";

// Prisma queries only. Writes ONLY the Audit.ai* columns: measured results are never touched.

export async function saveAiSuccess(
  auditId: string,
  data: { summary: string; recommendations: Recommendation[]; model: string; generatedAt: Date },
): Promise<void> {
  await prisma.audit.update({
    where: { id: auditId },
    data: {
      aiStatus: "SUCCESS",
      aiErrorCode: null,
      aiSummary: data.summary,
      aiRecommendations: data.recommendations,
      aiModel: data.model,
      aiGeneratedAt: data.generatedAt,
    },
    select: { id: true },
  });
}

export async function saveAiFailure(auditId: string, errorCode: string): Promise<void> {
  await prisma.audit.update({
    where: { id: auditId },
    data: { aiStatus: "FAILED", aiErrorCode: errorCode },
    select: { id: true },
  });
}
