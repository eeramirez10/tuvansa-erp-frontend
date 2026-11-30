import { apiClient } from "@/shared/api/api-client"
import type { BehaviorModule, BehaviorPilot, BehaviorResult } from "../model"

export async function getBehaviors(module?: BehaviorModule, signal?: AbortSignal) {
  const response = await apiClient.get<{ data: BehaviorResult }>("/general-data/behaviors", {
    params: { module },
    signal,
  })
  return response.data.data
}

export async function saveSalesDiscountBehavior(input: Pick<BehaviorPilot, "revision" | "override">) {
  const response = await apiClient.patch<{ data: typeof input }>("/general-data/behaviors/5", input)
  return response.data.data
}
