import { z } from "zod"

export type CompanyDetails = {
  name: string
  alias: string
  warehouse: string
  currency: string
  vatRate: number
  createdAt: string | null
  lastClosedAt: string | null
  captureFrom: string | null
  captureUntil: string | null
  fiscalFrom: string | null
  fiscalUntil: string | null
  invoiceType: string
  creditNoteType: string
}

export type MovementDirection = "previous" | "next"
export type MovementFilters = { search: string; module?: number; company?: number }
export type MovementPaging = MovementFilters & { limit: number; offset: number }
export type SettingValue = string | number | boolean
export type MovementSettings = Record<string, SettingValue>

export type MovementIdentity = { id: number; code: string; module: number; company: number }
export type MovementRow = MovementIdentity & { description: string }
export type MovementRecord = MovementIdentity & {
  settings: MovementSettings
  revision: number
  lastFolio: number
  updatedAt: string | null
  updatedBy: string | null
}
export type MovementDetail = MovementRecord & { hasPrevious: boolean; hasNext: boolean }
export type MovementResult = { items: MovementRow[]; total: number }
export type MovementEditor = { mode: "create" } | { mode: "edit" | "duplicate"; source: MovementDetail }
export type MovementSave =
  | { mode: "create"; requestKey: string; code: string; module: number; settings: MovementSettings }
  | { mode: "edit"; requestKey: string; id: number; revision: number; settings: MovementSettings }
  | { mode: "duplicate"; requestKey: string; id: number; revision: number; code: string; settings: MovementSettings }

export const movementFormSchema = z.object({
  code: z.string(),
  module: z.int().min(0).max(255),
  settings: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
})
export type MovementForm = z.infer<typeof movementFormSchema>
export const newMovementCode = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{1,2}$/, "Usa una o dos letras o números.")

export const movementModules = [
  { value: 0, label: "General" },
  { value: 1, label: "Cuentas por cobrar" },
  { value: 2, label: "Inventarios" },
  { value: 3, label: "Pedidos" },
  { value: 4, label: "Facturación" },
  { value: 5, label: "Cuentas por pagar" },
  { value: 6, label: "Órdenes de compra" },
  { value: 7, label: "Recepciones" },
  { value: 8, label: "Producción" },
  { value: 9, label: "Bancos" },
  { value: 10, label: "Contabilidad" },
]
export const moduleName = (module: number) => movementModules.find(item => item.value === module)?.label ?? String(module)
export const companyName = (company: number) => company === 0 ? "Compartido" : "México"
