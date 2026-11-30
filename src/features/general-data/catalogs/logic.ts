import { queryOptions } from "@tanstack/react-query"
import { catalogLinks, type CatalogFilter, type CatalogKind, type CatalogPage } from "./model"
import { getCatalogDetail, getCatalogList, getCatalogSchema } from "./services/catalog-service"

export const catalogKey = (kind: CatalogKind) => ["general-data", "catalogs", kind] as const
export const schemaOptions = (kind: CatalogKind, companyId: number) => queryOptions({
  queryKey: [...catalogKey(kind), "schema", companyId],
  queryFn: ({ signal }) => getCatalogSchema(kind, companyId, signal),
})
export const catalogDetailOptions = (kind: CatalogKind, id: number | null, filter: CatalogFilter) => queryOptions({
  queryKey: [...catalogKey(kind), "detail", id, filter],
  queryFn: ({ signal }) => getCatalogDetail(kind, id, filter, signal),
})
export const catalogListOptions = (kind: CatalogKind, filter: CatalogPage) => queryOptions({
  queryKey: [...catalogKey(kind), "list", filter],
  queryFn: ({ signal }) => getCatalogList(kind, filter, signal),
})

export function catalogPath(kind: CatalogKind, id?: number, filter?: CatalogFilter) {
  const params = new URLSearchParams()
  if (filter?.group) params.set("group", filter.group)
  if (filter?.module) params.set("module", String(filter.module))
  if (filter?.search) params.set("search", filter.search)
  return catalogLinks[kind].path + (id ? `/${id}` : "") + (params.size ? `?${params}` : "")
}

export function catalogFilter(kind: CatalogKind, params: URLSearchParams, companyId: number): CatalogFilter {
  const group = params.get("group")
  const module = params.get("module")
  return {
    companyId,
    group: group && /^[A-Z0-9]$/i.test(group) ? group : undefined,
    module: kind === "parameters" && module && /^[0-5]$/.test(module) ? Number(module) : undefined,
    search: (params.get("search") ?? "").trim().slice(0, 100) || undefined,
  }
}

