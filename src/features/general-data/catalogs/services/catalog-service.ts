import { apiClient } from "@/shared/api/api-client"
import type { CatalogChange, CatalogDetail, CatalogFilter, CatalogKind, CatalogPage, CatalogRecord, CatalogResult, CatalogSchema } from "../model"

const base = (kind: CatalogKind) => `/general-data/catalogs/${kind}`
type Response<T> = { data: T }

export async function getCatalogSchema(kind: CatalogKind, companyId: number, signal?: AbortSignal) {
  return (await apiClient.get<Response<CatalogSchema>>(`${base(kind)}/schema`, { params: { companyId }, signal })).data.data
}

export async function getCatalogList(kind: CatalogKind, params: CatalogPage, signal?: AbortSignal) {
  return (await apiClient.get<Response<CatalogResult>>(base(kind), { params, signal })).data.data
}

export async function getCatalogDetail(kind: CatalogKind, id: number | null, params: CatalogFilter, signal?: AbortSignal) {
  return (await apiClient.get<Response<CatalogDetail | null>>(`${base(kind)}/${id ?? "first"}`, { params, signal })).data.data
}

export async function stepCatalog(kind: CatalogKind, id: number, direction: "previous" | "next", params: CatalogFilter) {
  return (await apiClient.get<Response<CatalogDetail | null>>(`${base(kind)}/${id}/${direction}`, { params })).data.data
}

export async function saveCatalog(kind: CatalogKind, input: CatalogChange) {
  const { companyId } = input
  const config = { params: { companyId } }
  if (input.mode === "create") {
    const { requestKey, code, group, module, fields } = input
    return (await apiClient.post<Response<CatalogRecord>>(base(kind), { requestKey, code, group, module, fields }, config)).data.data
  }
  const resource = `${base(kind)}/${input.id}`
  const payload = { requestKey: input.requestKey, revision: input.revision }
  if (input.mode === "edit") {
    return (await apiClient.patch<Response<CatalogRecord>>(resource, { ...payload, fields: input.fields }, config)).data.data
  }
  if (input.mode === "duplicate") {
    return (await apiClient.post<Response<CatalogRecord>>(`${resource}/actions/duplicate`,
      { ...payload, code: input.code, fields: input.fields }, config)).data.data
  }
  return (await apiClient.post<Response<CatalogRecord>>(`${resource}/actions/remove`, payload, config)).data.data
}

