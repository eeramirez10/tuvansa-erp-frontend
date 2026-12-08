import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { orderKeys } from "@/features/sales/orders/logic"
import { Button } from "@/shared/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select"
import { useNavigate, useSearchParams } from "react-router"
import { paths } from "@/app/router/paths"
import { apiErrorCode } from "@/shared/api/api-error"
import { useInitialPageLoading } from "@/shared/hooks/use-initial-page-loading"
import { ErpDataDialog, ErpDataDialogBody } from "@/shared/ui/erp-data-dialog"
import { PageLoadingSkeleton } from "@/shared/ui/page-loading-skeleton"
import { Spinner } from "@/shared/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table"
import { AccessError } from "../users/components/directory-controls"
import { WebAccessGate } from "../users/components/web-access-gate"
import { behaviorOptions } from "./logic"
import { behaviorModuleLabel, behaviorModules, behaviorWindowId, type WebBehaviorSetting } from "./model"
import { saveWebBehavior } from "./services/behaviors-service"

const pilotChoices = [
  { value: "native", label: "Usar valor de OMNIS" },
  { value: "on", label: "Activar en la web" },
  { value: "off", label: "Desactivar en la web" },
] as const

const behaviorStatus = (enabled: boolean | null) => enabled === null ? "Sin dato" : enabled ? "Activo" : "Inactivo"
type PilotChoice = typeof pilotChoices[number]["value"]

function BehaviorSetting({ position, setting }: { position: number; setting: WebBehaviorSetting }) {
  const queryClient = useQueryClient()
  const current = setting.override === null ? "native" : setting.override ? "on" : "off"
  const [draft, setDraft] = useState<{ revision: number; value: PilotChoice; requestKey: string }>()
  const value = draft?.revision === setting.revision ? draft.value : current
  const save = useMutation({
    mutationFn: (input: Parameters<typeof saveWebBehavior>[1]) => saveWebBehavior(position, input),
    onSuccess: async () => {
      setDraft(undefined)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["general-data", "behaviors"] }),
        ...(position === 5 ? [queryClient.invalidateQueries({ queryKey: [...orderKeys.all, "capture"] })] : []),
      ])
    },
  })

  return <div className="grid gap-1 py-1">
    <span>Web · {behaviorStatus(setting.override ?? setting.nativeEnabled)}</span>
    <span className="text-muted-foreground">OMNIS · {behaviorStatus(setting.nativeEnabled)}</span>
    {setting.canEdit && <div className="flex flex-wrap items-center gap-1">
      <Select items={pilotChoices} value={value} disabled={save.isPending}
        onValueChange={next => {
          if (next !== null) {
            setDraft({ revision: setting.revision, value: next, requestKey: crypto.randomUUID() })
            save.reset()
          }
        }}>
        <SelectTrigger aria-label={`Comportamiento ${position} en la web`} size="sm"><SelectValue /></SelectTrigger>
        <SelectContent>{pilotChoices.map(choice => <SelectItem key={choice.value} value={choice.value}>{choice.label}</SelectItem>)}</SelectContent>
      </Select>
      <Button size="sm" disabled={value === current || save.isPending}
        onClick={() => {
          if (draft) save.mutate({ revision: draft.revision, override: value === "native" ? null : value === "on", requestKey: draft.requestKey })
        }}>
        {save.isPending && <Spinner />}Guardar
      </Button>
    </div>}
    {save.error && <AccessError error={save.error} retry={() => {
      if (apiErrorCode(save.error) === "BEHAVIOR_REVISION_CONFLICT") {
        void queryClient.invalidateQueries({ queryKey: ["general-data", "behaviors"] })
      } else if (save.variables) save.mutate(save.variables)
    }} />}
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
  const pageLoading = useInitialPageLoading(valid && query.isPending)
  const pendingModules = query.data?.pendingModules ?? []
  const pendingCoverage = module ? pendingModules.filter(item => item === module) : pendingModules
  const settings: Record<number, WebBehaviorSetting | undefined> = {
    5: query.data?.pilot,
    68: query.data?.receiveConfirmedPurchaseOrder,
    109: query.data?.purchaseOrderRetention,
  }

  if (pageLoading) return <PageLoadingSkeleton />

  return (
    <ErpDataDialog title="Comportamientos" description="Configuración de México" windowId={behaviorWindowId}
      primary keepMounted fillHeight defaultWidth={780} defaultHeight={560}
      onOpenChange={open => { if (!open) void navigate(paths.generalData) }}>
      <ErpDataDialogBody className="flex min-h-0 flex-1 flex-col gap-2 bg-card p-2 text-xs">
        {!valid && <p role="alert">El módulo indicado no es válido.</p>}
        {valid && checking && <p role="status" className="flex items-center gap-2"><Spinner />Consultando comportamientos</p>}
        {valid && query.isError && <AccessError error={query.error} retry={() => void query.refetch()} />}
        {valid && query.data && <>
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
                {query.data.items.map(({ position, label, modules, enabled, setting: configured, appliesInWeb }) => {
                  const setting = configured ?? settings[position]
                  return (
                    <TableRow key={position}>
                      <TableCell className="min-w-36 whitespace-normal">{label}</TableCell>
                      <TableCell className="whitespace-normal">
                        {modules.length ? modules.map(behaviorModuleLabel).join(", ") : "Solo en Todos"}
                      </TableCell>
                      <TableCell>
                        {setting ? <BehaviorSetting position={position} setting={setting} /> : behaviorStatus(enabled)}
                        {appliesInWeb === false && <span className="text-muted-foreground">Aplicación en la web pendiente</span>}
                        {appliesInWeb === true && <span className="text-muted-foreground">Cotejo con OMNIS pendiente</span>}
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
