import "server-only";
import type { DashboardStats } from "@/features/analytics/analytics.types";

// CONTRACT STUB — owned by the admin-backend agent. Keep this exact signature.

export async function getDashboardStats(): Promise<DashboardStats> {
  throw new Error("Not implemented: getDashboardStats");
}
