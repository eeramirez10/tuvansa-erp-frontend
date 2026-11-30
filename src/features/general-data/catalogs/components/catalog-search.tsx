import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { Button } from "@/shared/ui/button"
import { ErpDataDialog } from "@/shared/ui/erp-data-dialog"
import { Input } from "@/shared/ui/input"
import { Label } from "@/shared/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table"
import { AccessError } from "../../users/components/directory-controls"
import { catalogListOptions } from "../logic"
import type { CatalogFilter, CatalogKind, CatalogRow } from "../model"

const limit = 25

export function CatalogSearch({ kind, filter, close, select }: {
  kind: CatalogKind
  filter: CatalogFilter
  close: () => void
  select: (row: CatalogRow, filter: CatalogFilter) => void
}) {
  const [draft, setDraft] = useState(filter.search ?? "")
  const [search, setSearch] = useState(draft)
  const [offset, setOffset] = useState(0)
  const params = { ...filter, search, limit, offset }
  const query = useQuery(catalogListOptions(kind, params))
  return <ErpDataDialog title="Encuentra" description="Búsqueda por clave o descripción" windowId={`general-data-${kind}:search`}
    defaultWidth={580} defaultHeight={475} fillHeight onOpenChange={close}>
    <div className="grid gap-2 p-2 text-xs" onKeyDown={event => {
      if (event.key === "Escape") { event.stopPropagation(); close() }
    }}>
      <form className="flex items-end gap-2" onSubmit={event => {
        event.preventDefault()
        setSearch(draft.trim())
        setOffset(0)
      }}>
        <div className="grid flex-1 gap-1">
          <Label htmlFor="catalog-search-term">Clave o descripción</Label>
          <Input id="catalog-search-term" value={draft} maxLength={100} onChange={event => setDraft(event.target.value)} autoFocus />
        </div>
        <Button type="submit">Buscar</Button>
      </form>
      {query.isPending && <p role="status">Buscando…</p>}
      {query.error && <AccessError error={query.error} retry={() => void query.refetch()} />}
      {query.data?.total === 0 && <p role="status">No hay registros que coincidan con la búsqueda.</p>}
      {query.data && query.data.total > 0 && <>
        <Table>
          <TableHeader><TableRow><TableHead>Clave</TableHead><TableHead>Descripción</TableHead>
            {kind === "warehouses" && <TableHead>Multicía</TableHead>}</TableRow></TableHeader>
          <TableBody>{query.data.items.map(row => <TableRow key={row.id}>
            <TableCell><Button type="button" variant="link" onClick={() => select(row, params)}>{row.code || "Sin clave"}</Button></TableCell>
            <TableCell>{row.description}</TableCell>
            {kind === "warehouses" && <TableCell>{row.company || "Compartido"}</TableCell>}
          </TableRow>)}</TableBody>
        </Table>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" disabled={offset === 0} onClick={() => setOffset(offset - limit)}>Anterior</Button>
          <p role="status">{offset + 1}–{Math.min(offset + limit, query.data.total)} de {query.data.total}</p>
          <Button type="button" variant="outline" disabled={offset + limit >= query.data.total} onClick={() => setOffset(offset + limit)}>Siguiente</Button>
        </div>
      </>}
    </div>
  </ErpDataDialog>
}

