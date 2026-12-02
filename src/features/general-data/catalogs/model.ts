import { z } from "zod"
import { paths } from "@/app/router/paths"
import type { FieldDefinition, SettingValue } from "../components/settings-field"

export const catalogKinds = ["units", "parameters", "families", "warehouses"] as const
export const typedCatalogKinds = ["price-lists", "tariffs", "policies", "cost-centers", "locations", "tailoring", "titles"] as const
export type CatalogKind = typeof catalogKinds[number] | typeof typedCatalogKinds[number]
export type CatalogAction = "next" | "previous" | "search" | "create" | "edit" | "remove" | "duplicate"
export type CatalogPermissions = {
  open: boolean
  actions: Record<CatalogAction, boolean>
  groups: Record<string, boolean>
  modules: Record<number, boolean>
}
export const catalogLinks: Record<CatalogKind, { path: string; label: string }> = {
  units: { path: paths.measurementUnits, label: "Unidades de medida" },
  parameters: { path: paths.parameters, label: "Parámetros" },
  families: { path: paths.families, label: "Familias" },
  warehouses: { path: paths.warehouses, label: "Almacenes" },
  "price-lists": { path: paths.priceLists, label: "Listas de precios" },
  tariffs: { path: paths.tariffs, label: "Aranceles" },
  policies: { path: paths.catalogPolicies, label: "Políticas" },
  "cost-centers": { path: paths.costCenters, label: "Centros de costos" },
  locations: { path: paths.locations, label: "Localizaciones" },
  tailoring: { path: paths.tailoring, label: "Sastrería" },
  titles: { path: paths.titles, label: "Títulos" },
}

export type CatalogFilter = { companyId: number; group?: string; module?: number; search?: string }
export type CatalogPage = CatalogFilter & { limit: number; offset: number }
export type CatalogField = FieldDefinition & { section: string }
export type CatalogSchema = {
  label: string
  codeLength: number
  defaultGroup: string
  groups: Array<{ code: string; label: string }>
  permissions: CatalogPermissions
  modules: string[]
  fields: CatalogField[]
}
type Identity = { id: number; code: string; company: number; group: string }
export type CatalogRow = Identity & { description: string }
export type CatalogRecord = Identity & {
  fields: Record<string, SettingValue>
  deleted: boolean
  revision: number
  updatedAt: string | null
  updatedBy: string | null
}
export type CatalogDetail = CatalogRecord & { hasNext: boolean; hasPrevious: boolean }
export type CatalogResult = { items: CatalogRow[]; total: number }
export type CatalogEditor = { mode: "create" } | { mode: "edit" | "duplicate" | "remove"; record: CatalogDetail }
export type CatalogChange = (
  | { mode: "create"; code: string; group: string; module?: number; fields: CatalogForm["fields"] }
  | { mode: "edit"; id: number; revision: number; fields: CatalogForm["fields"] }
  | { mode: "duplicate"; id: number; revision: number; code: string; fields: CatalogForm["fields"] }
  | { mode: "remove"; id: number; revision: number }
) & { requestKey: string; companyId: number }

export const catalogFormSchema = z.object({
  code: z.string(),
  fields: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
})
export type CatalogForm = z.infer<typeof catalogFormSchema>

