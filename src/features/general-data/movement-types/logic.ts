import { queryOptions } from "@tanstack/react-query"
import { paths } from "@/app/router/paths"
import type { MovementFilters, MovementPaging } from "./model"
import { getCompanyDetails, getMovementType, listMovementTypes } from "./services/movement-types-service"

export const movementKey = ["general-data", "movement-types"] as const
export const initialFilters: MovementFilters = { search: "" }
export const companyOptions = (contextual: boolean) => queryOptions({
  queryKey: ["general-data", "company", contextual],
  queryFn: ({ signal }) => getCompanyDetails(contextual, signal),
})
export const movementSearchOptions = (filters: MovementPaging) => queryOptions({
  queryKey: [...movementKey, "search", filters],
  queryFn: ({ signal }) => listMovementTypes(filters, signal),
})
export const movementDetailOptions = (id: number | null, filters: MovementFilters) => queryOptions({
  queryKey: [...movementKey, "detail", id, filters],
  queryFn: ({ signal }) => getMovementType(id, filters, signal),
})

export function readMovementFilters(params: URLSearchParams): MovementFilters {
  const company = params.get("company")
  const module = params.get("module")
  return {
    search: (params.get("search") ?? "").trim().slice(0, 100),
    company: company === "0" || company === "1" ? Number(company) : undefined,
    module: module !== null && /^\d{1,3}$/.test(module) && Number(module) <= 255 ? Number(module) : undefined,
  }
}

export function movementPath(id: number, filters: MovementFilters) {
  const params = new URLSearchParams()
  if (filters.search) params.set("search", filters.search)
  if (filters.company !== undefined) params.set("company", String(filters.company))
  if (filters.module !== undefined) params.set("module", String(filters.module))
  return `${paths.movementTypes}/${id}${params.size ? `?${params}` : ""}`
}
