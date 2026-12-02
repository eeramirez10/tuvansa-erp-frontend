import { apiClient } from "@/shared/api/api-client"
import type { BehaviorModule, WebBehaviorSetting, BehaviorResult } from "../model"

export async function getBehaviors(module?: BehaviorModule, signal?: AbortSignal) {
  const response = await apiClient.get<{ data: BehaviorResult }>("/general-data/behaviors", {
    params: { module },
    signal,
  })
  return response.data.data
}

type SettingChange = Pick<WebBehaviorSetting, "revision" | "override">

export async function saveWebBehavior(position: number, input: SettingChange & { requestKey: string }) {
  const response = await apiClient.patch<{ data: SettingChange }>(`/general-data/behaviors/${position}`, input)
  return response.data.data
}
