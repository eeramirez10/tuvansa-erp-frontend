import { apiClient } from "@/shared/api/api-client"
import type { MovementDetail, MovementDirection, MovementFilters, MovementPaging, MovementRecord, MovementResult, MovementSave } from "../model"

const base = "/general-data/movement-types"
type Response<T> = { data: T }

export async function listMovementTypes(params: MovementPaging, signal?: AbortSignal) {
  return (await apiClient.get<Response<MovementResult>>(base, { params, signal })).data.data
}

export async function getMovementType(id: number | null, params: MovementFilters, signal?: AbortSignal) {
  return (await apiClient.get<Response<MovementDetail | null>>(`${base}/${id ?? "first"}`, { params, signal })).data.data
}

export async function adjacentMovementType(id: number, direction: MovementDirection, params: MovementFilters) {
  return (await apiClient.get<Response<MovementDetail | null>>(`${base}/${id}/${direction}`, { params })).data.data
}

export async function saveMovementType(input: MovementSave): Promise<MovementRecord> {
  if (input.mode === "create") {
    const { code, module, settings, requestKey } = input
    return (await apiClient.post<Response<MovementRecord>>(base, { code, module, settings, requestKey })).data.data
  }
  const { revision, settings, requestKey, id } = input
  const payload = { revision, settings, requestKey }
  return input.mode === "edit"
    ? (await apiClient.patch<Response<MovementRecord>>(`${base}/${id}`, payload)).data.data
    : (await apiClient.post<Response<MovementRecord>>(`${base}/${id}/actions/duplicate`, { ...payload, code: input.code })).data.data
}

export async function removeMovementType(id: number, revision: number, requestKey: string) {
  return (await apiClient.post<Response<MovementRecord>>(`${base}/${id}/actions/remove`, { revision, requestKey })).data.data
}

export async function assignMexicoOrderType(id: number, revision: number, assignmentRevision: number, requestKey: string) {
  return (await apiClient.post<Response<MovementRecord>>(`${base}/${id}/actions/assign-mexico-order`,
    { revision, assignmentRevision, requestKey })).data.data
}
