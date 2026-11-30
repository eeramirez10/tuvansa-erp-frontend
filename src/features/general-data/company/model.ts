import type { FieldDefinition, SettingValue } from "../components/settings-field"

export const companySections = [
  "general", "currencies", "accounts", "address", "special-parameters", "commission-volume", "inventory-specifications",
] as const
export type CompanySectionName = typeof companySections[number]
export type CompanyAction = CompanySectionName | "key" | "csd-key" | "csd" | "cfd-tools" | "joy" | "tty"
export type CompanyField = FieldDefinition & { group: string }
export type CompanyValues = Record<string, SettingValue>
export type CompanySection = {
  section: CompanySectionName
  fields: CompanyField[]
  values: CompanyValues
  revision: number
  updatedAt: string | null
  updatedBy: string | null
}
export type CompanyDetails = CompanySection & { actions: Record<CompanyAction, boolean> }
export type CompanyChange = { section: CompanySectionName; requestKey: string; revision: number; values: CompanyValues }

export const companyActionGroups = [
  [
    { id: "general", label: "Editar" },
    { id: "key", label: "Clave" },
    { id: "currencies", label: "Monedas" },
    { id: "accounts", label: "Cuentas" },
    { id: "address", label: "Dirección" },
  ],
  [
    { id: "special-parameters", label: "Parámetros Esp." },
    { id: "commission-volume", label: "Vol. Comisiones" },
    { id: "csd-key", label: "Clave de los CSD" },
    { id: "csd", label: "CSD" },
    { id: "cfd-tools", label: "Utilidades de CFDs" },
  ],
  [{ id: "joy", label: "JOY" }],
  [{ id: "inventory-specifications", label: "Especific Inv." }],
] as const satisfies ReadonlyArray<ReadonlyArray<{ id: CompanyAction; label: string }>>

export const integrationNotices = {
  key: "La gestión de Clave requiere el servicio de licencias y credenciales de Omnis.",
  "csd-key": "Clave de los CSD requiere la integración fiscal con SEP y el almacén seguro de certificados.",
  csd: "CSD requiere el servicio fiscal y un almacén de Certificados de Sello Digital.",
  "cfd-tools": "Utilidades de CFDs requiere el servicio fiscal de comprobantes digitales.",
  joy: "JOY requiere la interfaz JOY y su dispositivo conectado.",
  tty: "TTY.DRV requiere el controlador de impresión TTY y una impresora matriz configurada.",
} as const

