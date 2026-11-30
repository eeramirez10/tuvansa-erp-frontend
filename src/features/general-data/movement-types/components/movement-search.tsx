import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { AccessError, DirectoryPagination } from "@/features/general-data/users/components/directory-controls"
import { Button } from "@/shared/ui/button"
import { ErpDataDialog, ErpDataDialogBody } from "@/shared/ui/erp-data-dialog"
import { Input } from "@/shared/ui/input"
import { Label } from "@/shared/ui/label"
import { Spinner } from "@/shared/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table"
import { movementSearchOptions } from "../logic"
import { companyName, moduleName, movementModules, type MovementFilters } from "../model"
import { NumberSelect } from "./movement-fields"

const limit = 12
const all = { value: -1, label: "Todos" }
const modules = [all, ...movementModules]
const companies = [{ value: -1, label: "Todas" }, { value: 1, label: "México" }, { value: 0, label: "Compartido" }]

export function MovementSearch({ initialFilters, close, select }: {
  initialFilters: MovementFilters
  close: () => void
  select: (id: number, filters: MovementFilters) => void
}) {
  const [filters, setFilters] = useState(initialFilters)
  const [offset, setOffset] = useState(0)
  const query = useQuery(movementSearchOptions({ ...filters, search: filters.search.trim(), limit, offset }))
  const update = (change: Partial<MovementFilters>) => {
    setOffset(0)
    setFilters(previous => ({ ...previous, ...change }))
  }

  return <ErpDataDialog title="Encuentra tipo de movimiento" description="Tipos de movimiento"
    defaultWidth={740} defaultHeight={510} fillHeight onOpenChange={open => { if (!open) close() }}>
    <ErpDataDialogBody className="flex min-h-0 flex-1 flex-col gap-3 p-3"
      onKeyDown={event => {
        if (event.key !== "Escape" || event.defaultPrevented || (event.target instanceof Element && event.target.closest("[role=listbox]"))) return
        event.preventDefault()
        event.stopPropagation()
        close()
      }}>
      <div className="flex flex-wrap items-end gap-2">
        <div className="grid min-w-44 flex-1 gap-1">
          <Label htmlFor="movement-search">Clave o descripción</Label>
          <Input id="movement-search" autoFocus maxLength={100} value={filters.search}
            onChange={event => update({ search: event.target.value })}
            onKeyDown={event => {
              const first = query.data?.items[0]
              if (event.key === "Enter" && !event.nativeEvent.isComposing && first) {
                event.preventDefault()
                select(first.id, filters)
              }
            }} />
        </div>
        <div className="grid min-w-32 gap-1">
          <Label htmlFor="movement-search-module">Módulo</Label>
          <NumberSelect id="movement-search-module" value={filters.module ?? -1} choices={modules}
            onChange={module => update({ module: module < 0 ? undefined : module })} />
        </div>
        <div className="grid min-w-28 gap-1">
          <Label htmlFor="movement-search-company">Compañía</Label>
          <NumberSelect id="movement-search-company" value={filters.company ?? -1} choices={companies}
            onChange={company => update({ company: company < 0 ? undefined : company })} />
        </div>
      </div>
      {query.isPending && <p role="status" className="flex items-center gap-2"><Spinner />Consultando tipos de movimiento</p>}
      {query.isError && <AccessError error={query.error} retry={() => void query.refetch()} />}
      {query.data && <>
        <div className="min-h-0 flex-1 overflow-auto rounded-md border">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Clave</TableHead><TableHead>Descripción</TableHead><TableHead>Módulo</TableHead><TableHead>Compañía</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {query.data.items.length === 0 && <TableRow><TableCell colSpan={4}>Sin resultados para estos filtros</TableCell></TableRow>}
              {query.data.items.map(row => <TableRow key={row.id} className="cursor-pointer" onClick={() => select(row.id, filters)}>
                <TableCell><Button variant="link" size="sm" className="h-auto p-0" onClick={event => {
                  event.stopPropagation()
                  select(row.id, filters)
                }}>{row.code || "—"}</Button></TableCell>
                <TableCell>{row.description}</TableCell>
                <TableCell>{moduleName(row.module)}</TableCell>
                <TableCell>{companyName(row.company)}</TableCell>
              </TableRow>)}
            </TableBody>
          </Table>
        </div>
        <DirectoryPagination offset={offset} limit={limit} total={query.data.total} move={setOffset} />
      </>}
      <div className="mt-auto flex justify-end"><Button variant="outline" onClick={close}>Cancelar</Button></div>
    </ErpDataDialogBody>
  </ErpDataDialog>
}
