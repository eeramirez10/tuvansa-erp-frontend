import type { SettingValue } from "./model"

export type Choice = { value: number; label: string }
export type SettingField =
  | { key: string; label: string; max: number; multiline?: boolean }
  | { key: string; label: string; kind: "number"; min: number; max: number; step: number }
  | { key: string; label: string; kind: "check" }
  | { key: string; label: string; kind: "select"; choices: Choice[] }

const text = (key: string, label: string, max: number, multiline = false): SettingField => ({ key, label, max, multiline })
const number = (key: string, label: string, max = 255, min = 0, step = 1): SettingField =>
  ({ key, label, kind: "number", min, max, step })
const percent = (key: string, label: string) => number(key, label, 100, 0, 0.01)
const effect = (key: string, label: string) => number(key, label, 1, -1)
const size = (key: string, label: string) => number(key, label, 9999999999, 0, 0.01)
const check = (key: string, label: string): SettingField => ({ key, label, kind: "check" })
const fiscalTypes = ["No", "Factura", "Nota de débito", "Nota de crédito"].map((label, value) => ({ label, value }))

export const settingSections: { title: string; fields: SettingField[] }[] = [
  { title: "Numeración", fields: [
    number("number", "Número", 2147483647), number("numberWidth", "Ceros a la izquierda"),
    number("seriesLength", "Longitud de la serie"), text("sequenceType", "Consecutivo", 2),
  ] },
  { title: "IVA y retenciones", fields: [
    percent("vat", "IVA normal"), percent("borderVat", "IVA frontera"), percent("exportVat", "IVA exportación"),
    percent("vatWithholding", "Ret. IVA"), number("incomeWithholding", "Ret. ISR"),
  ] },
  { title: "Efectos", fields: [
    effect("receivablesEffect", "Afecta CxC / CxP"), effect("inventoryEffect", "Afecta Inventarios"),
    effect("agentEffect", "Afecta Agente"), effect("salesEffect", "Afecta Ventas / Compras"),
    effect("bankEffect", "Afecta Bancos"), number("termEffect", "Afecta Plazo"),
    number("accountMode", "Modo contable"), text("account", "Cuenta contable", 16),
  ] },
  { title: "Conversión y CFD", fields: [
    text("warehouse", "Almacén", 6), text("convertTo", "Convertir a", 2),
    text("franchiseConvertTo", "Franquicia convertir a", 2), text("businessConvertTo", "Negocio convertir a", 2),
    text("groupConvertTo", "Grupo convertir a", 2), { key: "cfd", label: "CFD", kind: "select", choices: fiscalTypes },
    check("acceptsTransfers", "Acepta traspasos"), check("webReservation", "Aparta web"),
  ] },
  { title: "Formato", fields: [
    text("format", "Formato", 15), number("copies", "Copias"), check("adHoc", "Ad Hoc"), check("noPadding", "No rellenar"),
    size("length", "Largo"), size("spacing", "Separación"), size("topMargin", "Margen superior"),
    size("bottomMargin", "Margen inferior"), text("beforeText", "Caracteres antes", 15), text("afterText", "Caracteres después", 15),
  ] },
  { title: "Títulos y textos", fields: [
    ...Array.from({ length: 5 }, (_, index) => text(`title${index + 1}`, `Título ${index + 1}`, 15)),
    text("text1", "Texto 1", 8192, true), text("text2", "Texto 2", 8192, true), text("users", "Usuarios", 1240, true),
  ] },
]

export const defaultSettings = Object.fromEntries([
  ["description", ""],
  ...settingSections.flatMap(({ fields }) => fields.map(setting => [
    setting.key, !("kind" in setting) ? "" : setting.kind === "check" ? false : 0,
  ])),
]) as Record<string, SettingValue>
