import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { orderKeys } from "@/features/sales/orders/logic"
import { Button } from "@/shared/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select"
import { useNavigate, useSearchParams } from "react-router"
import { paths } from "@/app/router/paths"
import { ErpDataDialog, ErpDataDialogBody } from "@/shared/ui/erp-data-dialog"
import { Spinner } from "@/shared/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table"
import { AccessError } from "../users/components/directory-controls"
import { WebAccessGate } from "../users/components/web-access-gate"
import { behaviorOptions } from "./logic"
import { behaviorModuleLabel, behaviorModules, behaviorWindowId, type WebBehaviorPosition, type WebBehaviorSetting } from "./model"
import { saveWebBehavior } from "./services/behaviors-service"

const pilotChoices = [
  { value: "native", label: "Usar valor de OMNIS" },
  { value: "on", label: "Activar en la web" },
  { value: "off", label: "Desactivar en la web" },
] as const

const behaviorStatus = (enabled: boolean | null) => enabled === null ? "Sin dato" : enabled ? "Activo" : "Inactivo"
type PilotChoice = typeof pilotChoices[number]["value"]

function BehaviorSetting({ position, setting }: { position: WebBehaviorPosition; setting: WebBehaviorSetting }) {
  const queryClient = useQueryClient()
  const current = setting.override === null ? "native" : setting.override ? "on" : "off"
  const [draft, setDraft] = useState<{ revision: number; value: PilotChoice }>()
  const value = draft?.revision === setting.revision ? draft.value : current
  const save = useMutation({
    mutationFn: (input: Pick<WebBehaviorSetting, "revision" | "override">) => saveWebBehavior(position, input),
    onSuccess: async () => {
      setDraft(undefined)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["general-data", "behaviors"] }),
        ...(position === 5 ? [queryClient.invalidateQueries({ queryKey: [...orderKeys.all, "capture"] })] : []),
      ])
    },
  })

  return <div className="grid gap-1 py-1">
    <span>{position === 5 ? "Piloto web" : "Recepciones web"} · {behaviorStatus(setting.override ?? setting.nativeEnabled)}</span>
    <span className="text-muted-foreground">OMNIS · {behaviorStatus(setting.nativeEnabled)}</span>
    {setting.canEdit && <div className="flex flex-wrap items-center gap-1">
      <Select items={pilotChoices} value={value} disabled={save.isPending}
        onValueChange={next => { if (next !== null) { setDraft({ revision: setting.revision, value: next }); save.reset() } }}>
        <SelectTrigger aria-label={`Comportamiento ${position} para ${position === 5 ? "Ventas" : "Recepciones"} web`} size="sm"><SelectValue /></SelectTrigger>
        <SelectContent>{pilotChoices.map(choice => <SelectItem key={choice.value} value={choice.value}>{choice.label}</SelectItem>)}</SelectContent>
      </Select>
      <Button size="sm" disabled={value === current || save.isPending}
        onClick={() => save.mutate({ revision: setting.revision, override: value === "native" ? null : value === "on" })}>
        {save.isPending && <Spinner />}Guardar
      </Button>
    </div>}
    {save.error && <AccessError error={save.error} retry={() => void queryClient.invalidateQueries({ queryKey: ["general-data", "behaviors"] })} />}
  </div>
}

function BehaviorsWindow() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const filters = params.getAll("modulo")
  const module = behaviorModules.find(item => item.value === filters[0])?.value
  const valid = filters.length === 0 || (filters.length === 1 && module !== undefined)
  const query = useQuery({ ...behaviorOptions(module), enabled: valid })
  const checking = query.isPending || query.fetchStatus !== "idle"
  const pendingModules = query.data?.pendingModules ?? []
  const pendingCoverage = module ? pendingModules.filter(item => item === module) : pendingModules
  const settings: Record<WebBehaviorPosition, WebBehaviorSetting | undefined> = {
    5: query.data?.pilot,
    68: query.data?.receiveConfirmedPurchaseOrder,
    109: query.data?.purchaseOrderRetention,
  }

  return (
    <ErpDataDialog title="Comportamientos" description="Consulta de la configuración de México" windowId={behaviorWindowId}
      primary keepMounted fillHeight defaultWidth={780} defaultHeight={560}
      onOpenChange={open => { if (!open) void navigate(paths.generalData) }}>
      <ErpDataDialogBody className="flex min-h-0 flex-1 flex-col gap-2 bg-card p-2 text-xs">
        {!valid && <p role="alert">El módulo indicado no es válido.</p>}
        {valid && checking && <p role="status" className="flex items-center gap-2"><Spinner />Consultando comportamientos</p>}
        {valid && !checking && query.isError && <AccessError error={query.error} retry={() => void query.refetch()} />}
        {valid && !checking && query.isSuccess && <>
          <p className="font-medium">{module ? behaviorModuleLabel(module) : "Todos los módulos"}</p>
          {pendingCoverage.length > 0 && <p className="text-muted-foreground">
            {module
              ? "Faltan opciones por verificar en este módulo."
              : `Cobertura parcial en ${pendingCoverage.map(behaviorModuleLabel).join(", ")}.`}
          </p>}
          {query.data.items.length === 0 ? <p>No hay opciones verificadas para este módulo.</p> : (
            <Table aria-label="Opciones de Comportamientos" containerClassName="min-h-0 flex-1 overflow-auto rounded-sm border">
              <TableHeader className="sticky top-0 bg-card">
                <TableRow>
                  <TableHead scope="col">Comportamiento</TableHead>
                  <TableHead scope="col">Módulo</TableHead>
                  <TableHead scope="col">Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.items.map(({ position, label, modules, enabled }) => {
                  const editable = position === 5 || position === 68 || position === 109
                  const setting = editable ? settings[position] : undefined
                  return (
                    <TableRow key={position}>
                      <TableCell className="min-w-36 whitespace-normal">{label}</TableCell>
                      <TableCell className="whitespace-normal">
                        {modules.length ? modules.map(behaviorModuleLabel).join(", ") : "Solo en Todos"}
                      </TableCell>
                      <TableCell>
                        {editable && setting ? <BehaviorSetting position={position} setting={setting} /> : behaviorStatus(enabled)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </>}
      </ErpDataDialogBody>
    </ErpDataDialog>
  )
}

export function Component() {
  return <WebAccessGate capability="behaviors">{() => <BehaviorsWindow />}</WebAccessGate>
}
