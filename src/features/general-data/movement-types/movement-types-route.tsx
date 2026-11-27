import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useRef, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router"
import { WebAccessGate } from "@/features/general-data/users/components/web-access-gate"
import { AccessError } from "@/features/general-data/users/components/directory-controls"
import type { WebSession } from "@/features/general-data/users/model"
import { Button } from "@/shared/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card"
import { Spinner } from "@/shared/ui/spinner"
import { MovementTypeForm } from "./components/movement-form"
import { MovementSearch } from "./components/movement-search"
import { initialFilters, movementDetailOptions, movementKey, movementPath, readMovementFilters } from "./logic"
import type { MovementDirection, MovementEditor, MovementFilters } from "./model"
import { adjacentMovementType } from "./services/movement-types-service"

function MovementTypes({ actions }: { actions: WebSession["capabilities"]["movementActions"] }) {
  const { movementId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const cache = useQueryClient()
  const searchButton = useRef<HTMLButtonElement>(null)
  const [editor, setEditor] = useState<MovementEditor>()
  const [searching, setSearching] = useState(false)
  const [notice, setNotice] = useState("")
  const id = movementId ? Number(movementId) : null
  const valid = movementId === undefined || (/^[1-9]\d*$/.test(movementId) && Number.isSafeInteger(id))
  const filters = actions.search && id ? readMovementFilters(params) : initialFilters
  const detail = useQuery({ ...movementDetailOptions(id, filters), enabled: valid })
  const record = detail.isError ? undefined : detail.data ?? undefined

  const select = (id: number, selection: MovementFilters) => void navigate(movementPath(id, selection))
  const step = useMutation({
    mutationFn: ({ id, direction }: { id: number; direction: MovementDirection }) => adjacentMovementType(id, direction, filters),
    onSuccess: next => {
      if (next) {
        cache.setQueryData(movementDetailOptions(next.id, filters).queryKey, next)
        select(next.id, filters)
      } else {
        void detail.refetch()
      }
    },
  })
  const closeSearch = () => {
    setSearching(false)
    requestAnimationFrame(() => searchButton.current?.focus())
  }
  const busy = searching || step.isPending || Boolean(editor)
  const start = (next: MovementEditor) => {
    setNotice("")
    step.reset()
    setEditor(next)
  }
  const move = (direction: MovementDirection) => {
    if (!record) return
    setNotice("")
    step.mutate({ id: record.id, direction })
  }

  return <Card className="mx-auto w-full max-w-6xl">
    <CardHeader className="border-b bg-muted/35"><CardTitle>Tipos de movimiento</CardTitle></CardHeader>
    <CardContent className="grid items-start gap-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <aside aria-label="Acciones de tipos de movimiento" className="rounded-md border bg-muted/25">
        <h2 className="rounded-t-md border-b bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">Acciones</h2>
        <div className="grid grid-cols-2 gap-1.5 p-2 sm:grid-cols-1">
          <Button variant="outline" disabled={busy || !actions.next || !record?.hasNext} onClick={() => move("next")}>Siguiente</Button>
          <Button variant="outline" disabled={busy || !actions.previous || !record?.hasPrevious} onClick={() => move("previous")}>Anterior</Button>
          <Button ref={searchButton} variant="outline" disabled={busy || !actions.search} onClick={() => setSearching(true)}>Encuentra</Button>
          <Button disabled={busy || !actions.create} onClick={() => start({ mode: "create" })}>Alta</Button>
          <Button variant="outline" disabled={busy || !actions.edit || record?.company !== 1}
            onClick={() => { if (record) start({ mode: "edit", source: record }) }}>Cambio</Button>
          <Button variant="outline" disabled={busy || !actions.create || !record}
            onClick={() => { if (record) start({ mode: "duplicate", source: record }) }}>Duplica</Button>
        </div>
      </aside>
      <div className="grid min-w-0 gap-3">
        {(!valid) && <p role="alert">El identificador del tipo de movimiento es inválido.</p>}
        {(valid && detail.isPending || step.isPending) && <p role="status" className="flex items-center gap-2"><Spinner />Consultando ficha</p>}
        {detail.isError && <AccessError error={detail.error} retry={() => void detail.refetch()} />}
        {step.error && <AccessError error={step.error} retry={() => step.variables && step.mutate(step.variables)} />}
        {detail.data === null && !editor && <p>No hay tipos de movimiento disponibles.</p>}
        {notice && <p role="status" className="text-primary">{notice}</p>}
        {(record || editor) && <MovementTypeForm
          key={editor ? editor.mode : `view-${record?.id}-${record?.revision}`}
          record={record} editor={editor} onCancel={() => setEditor(undefined)}
          onReload={() => { setEditor(undefined); void detail.refetch() }}
          onSaved={saved => {
            setEditor(undefined)
            setNotice("Tipo de movimiento guardado.")
            void cache.invalidateQueries({ queryKey: movementKey })
            select(saved.id, filters)
          }}
        />}
      </div>
    </CardContent>
    {searching && <MovementSearch initialFilters={filters} close={closeSearch} select={(id, selection) => {
      setNotice("")
      step.reset()
      closeSearch()
      select(id, selection)
    }} />}
  </Card>
}

export function Component() {
  return <WebAccessGate capability="movementTypes">
    {session => <MovementTypes key={session.user.id} actions={session.capabilities.movementActions} />}
  </WebAccessGate>
}
