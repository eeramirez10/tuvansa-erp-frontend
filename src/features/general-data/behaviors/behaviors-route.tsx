import { useQuery } from "@tanstack/react-query"
import { useNavigate, useSearchParams } from "react-router"
import { paths } from "@/app/router/paths"
import { ErpDataDialog, ErpDataDialogBody } from "@/shared/ui/erp-data-dialog"
import { Spinner } from "@/shared/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table"
import { AccessError } from "../users/components/directory-controls"
import { WebAccessGate } from "../users/components/web-access-gate"
import { behaviorOptions } from "./logic"
import { behaviorModuleLabel, behaviorModules, behaviorWindowId } from "./model"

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
                {query.data.items.map(({ position, label, modules, enabled }) => (
                  <TableRow key={position}>
                    <TableCell className="min-w-36 whitespace-normal">{label}</TableCell>
                    <TableCell className="whitespace-normal">
                      {modules.length ? modules.map(behaviorModuleLabel).join(", ") : "Solo en Todos"}
                    </TableCell>
                    <TableCell>{enabled === null ? "Sin dato" : enabled ? "Activo" : "Inactivo"}</TableCell>
                  </TableRow>
                ))}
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
