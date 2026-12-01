import { apiClient } from "@/shared/api/api-client"
import type { BehaviorModule, WebBehaviorPosition, WebBehaviorSetting, BehaviorResult } from "../model"

export async function getBehaviors(module?: BehaviorModule, signal?: AbortSignal) {
  const response = await apiClient.get<{ data: BehaviorResult }>("/general-data/behaviors", {
    params: { module },
    signal,
  })
  return response.data.data
}

export async function saveWebBehavior(position: WebBehaviorPosition, input: Pick<WebBehaviorSetting, "revision" | "override">) {
  const response = await apiClient.patch<{ data: typeof input }>(`/general-data/behaviors/${position}`, input)
  return response.data.data
}
