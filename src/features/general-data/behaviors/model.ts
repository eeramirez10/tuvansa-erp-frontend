import { paths } from "@/app/router/paths"

export const behaviorModules = [
  { value: "CLI", label: "Clientes" },
  { value: "INV", label: "Inventarios" },
  { value: "PED", label: "Pedidos" },
  { value: "FACT", label: "Facturacion" },
  { value: "POS", label: "POS" },
  { value: "PRV", label: "Proveedores" },
  { value: "OCOM", label: "O.C." },
  { value: "REC", label: "Recepciones" },
  { value: "PDC", label: "Produccion" },
  { value: "CON", label: "Contabilidad" },
  { value: "CIA", label: "Generales" },
] as const

export type BehaviorModule = typeof behaviorModules[number]["value"]
export type WebBehaviorSetting = { revision: number; override: boolean | null; nativeEnabled: boolean | null; canEdit: boolean }
export type BehaviorResult = {
  items: { position: number; label: string; modules: BehaviorModule[]; enabled: boolean | null; setting?: WebBehaviorSetting; appliesInWeb?: boolean }[]
  pendingModules: BehaviorModule[]
  pilot?: WebBehaviorSetting
  receiveConfirmedPurchaseOrder?: WebBehaviorSetting
  purchaseOrderRetention?: WebBehaviorSetting
}

export const behaviorWindowId = "general-data-behaviors"
export const behaviorPath = (module?: BehaviorModule) => module ? `${paths.behaviors}?modulo=${module}` : paths.behaviors
export const behaviorModuleLabel = (module: BehaviorModule) => behaviorModules.find(item => item.value === module)?.label ?? module
