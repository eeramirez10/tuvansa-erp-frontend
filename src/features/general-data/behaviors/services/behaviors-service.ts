import { apiClient } from "@/shared/api/api-client"
import type { BehaviorModule, BehaviorResult } from "../model"

export async function getBehaviors(module?: BehaviorModule, signal?: AbortSignal) {
  const response = await apiClient.get<{ data: BehaviorResult }>("/general-data/behaviors", {
    params: { module },
    signal,
  })
  return response.data.data
}
