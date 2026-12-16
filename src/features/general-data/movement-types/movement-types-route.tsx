import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useRef, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router"
import { paths } from "@/app/router/paths"
import { WebAccessGate } from "@/features/general-data/users/components/web-access-gate"
import { AccessError } from "@/features/general-data/users/components/directory-controls"
import type { WebSession } from "@/features/general-data/users/model"
import { useInitialPageLoading } from "@/shared/hooks/use-initial-page-loading"
import { Button } from "@/shared/ui/button"
import { ErpDataDialog, ErpDataDialogBody } from "@/shared/ui/erp-data-dialog"
import { PageLoadingSkeleton } from "@/shared/ui/page-loading-skeleton"
import { Spinner } from "@/shared/ui/spinner"
import { MovementTypeForm } from "./components/movement-form"
import { MovementSearch } from "./components/movement-search"
import { initialFilters, movementDetailOptions, movementKey, movementPath, readMovementFilters } from "./logic"
import type { MovementDirection, MovementEditor, MovementFilters } from "./model"
import { adjacentMovementType, assignMexicoOrderType, removeMovementType } from "./services/movement-types-service"

function MovementTypes({ actions }: { actions: WebSession["capabilities"]["movementActions"] }) {
  const { movementId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const cache = useQueryClient()
  const searchButton = useRef<HTMLButtonElement>(null)
  const [editor, setEditor] = useState<MovementEditor>()
  const [removing, setRemoving] = useState<{ id: number; revision: number; code: string; requestKey: string }>()
  const [assigning, setAssigning] = useState<{ id: number; revision: number; assignmentRevision: number; code: string; requestKey: string }>()
  const [searching, setSearching] = useState(false)
  const [notice, setNotice] = useState("")
  const id = movementId ? Number(movementId) : null
  const valid = movementId === undefined || (/^[1-9]\d*$/.test(movementId) && Number.isSafeInteger(id))
  const filters = actions.search && id ? readMovementFilters(params) : initialFilters
  const detail = useQuery({ ...movementDetailOptions(id, filters), enabled: valid })
  const pageLoading = useInitialPageLoading(valid && detail.isPending)
  const record = detail.isError ? undefined : detail.data ?? undefined
  const isOrderType = record?.module === 3 && (record.company === 1 || record.company === 0)
  const isAssigned = Boolean(record && record.mexicoOrderDefault?.typeId === record.id)

  const select = (id: number, selection: MovementFilters) => void navigate(movementPath(id, selection))
  const remove = useMutation({
    mutationFn: ({ id, revision, requestKey }: NonNullable<typeof removing>) => removeMovementType(id, revision, requestKey),
    onSuccess: () => {
      setRemoving(undefined)
      setNotice("Tipo de movimiento dado de baja.")
      void cache.invalidateQueries({ queryKey: movementKey })
      void navigate(paths.movementTypes)
    },
  })
  const assign = useMutation({
    mutationFn: ({ id, revision, assignmentRevision, requestKey }: NonNullable<typeof assigning>) =>
      assignMexicoOrderType(id, revision, assignmentRevision, requestKey),
    onSuccess: () => {
      setAssigning(undefined)
      setNotice("Tipo de pedido de México guardado.")
      void cache.invalidateQueries({ queryKey: movementKey })
    },
  })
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
  const busy = searching || step.isPending || Boolean(editor || removing || assigning)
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

  if (pageLoading) return <PageLoadingSkeleton />

  return <ErpDataDialog title="Tipos de movimiento" description="Ficha del catálogo de tipos de movimiento"
    windowId="general-data-movement-types" defaultWidth={940} defaultHeight={690} fillHeight keepMounted primary
    onOpenChange={open => { if (!open) void navigate(paths.generalData) }}>
    <ErpDataDialogBody className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto bg-card p-3 text-xs @md/dialog:grid-cols-[minmax(0,1fr)_9rem] @md/dialog:content-stretch @md/dialog:overflow-hidden">
      <aside aria-label="Acciones de tipos de movimiento" className="self-start rounded-md border bg-muted/25 @md/dialog:col-start-2 @md/dialog:row-start-1 @md/dialog:max-h-full @md/dialog:overflow-y-auto">
        <h2 className="rounded-t-md border-b bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">Acciones</h2>
        <div className="grid grid-cols-2 gap-1.5 p-2 @md/dialog:grid-cols-1">
          <Button variant="outline" disabled={busy || !actions.next || !record?.hasNext} onClick={() => move("next")}>Siguiente</Button>
          <Button variant="outline" disabled={busy || !actions.previous || !record?.hasPrevious} onClick={() => move("previous")}>Anterior</Button>
          <Button ref={searchButton} variant="outline" disabled={busy || !actions.search} onClick={() => setSearching(true)}>Encuentra</Button>
          <Button disabled={busy || !actions.create} onClick={() => start({ mode: "create" })}>Alta</Button>
          <Button variant="outline" disabled={busy || !actions.edit || !record}
            onClick={() => { if (record) start({ mode: "edit", source: record }) }}>Cambio</Button>
          <Button variant="outline" disabled={busy || !actions.create || !record}
            onClick={() => { if (record) start({ mode: "duplicate", source: record }) }}>Duplica</Button>
          {actions.remove && <Button variant="outline" disabled={busy || !record?.removable} onClick={() => {
            if (!record) return
            setNotice("")
            remove.reset()
            setRemoving({ id: record.id, revision: record.revision, code: record.code, requestKey: crypto.randomUUID() })
          }}>Baja</Button>}
        </div>
        {record && !actions.edit && <p className="px-2 pb-2 text-muted-foreground">Tu grupo necesita permiso de Cambio para editar esta ficha.</p>}
      </aside>
      <div className="grid min-h-0 min-w-0 content-start gap-3 @md/dialog:col-start-1 @md/dialog:row-start-1 @md/dialog:overflow-y-auto @md/dialog:pr-2">
        {(!valid) && <p role="alert">El identificador del tipo de movimiento es inválido.</p>}
        {(valid && detail.isPending || step.isPending) && <p role="status" className="flex items-center gap-2"><Spinner />Consultando ficha</p>}
        {detail.isError && <AccessError error={detail.error} retry={() => void detail.refetch()} />}
        {step.error && <AccessError error={step.error} retry={() => step.variables && step.mutate(step.variables)} />}
        {detail.data === null && !editor && <p>No hay tipos de movimiento disponibles.</p>}
        {notice && <p role="status" className="text-primary">{notice}</p>}
        {isOrderType && !editor && !assigning && (isAssigned
          ? <p className="text-primary">Tipo de pedido de México</p>
          : actions.edit && <div><Button variant="outline" disabled={busy || detail.isFetching} onClick={() => {
            setNotice("")
            assign.reset()
            setAssigning({ id: record.id, revision: record.revision, assignmentRevision: record.mexicoOrderDefault?.revision ?? 0,
              code: record.code, requestKey: crypto.randomUUID() })
          }}>Usar como tipo de pedido de México</Button></div>)}
        {assigning && <div className="grid gap-2 rounded-md border p-2">
          <p>¿Usar {assigning.code} en las nuevas capturas de Pedido de México?</p>
          {assign.error && <AccessError error={assign.error} />}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={assign.isPending} onClick={() => {
              setAssigning(undefined)
              void detail.refetch()
            }}>Cancelar</Button>
            <Button disabled={assign.isPending} onClick={() => assign.mutate(assigning)}>Confirmar asignación</Button>
          </div>
        </div>}
        {removing && <div className="grid gap-2 rounded-md border p-2">
          <p>¿Dar de baja el tipo {removing.code}?</p>
          {remove.error && <AccessError error={remove.error} />}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={remove.isPending} onClick={() => { setRemoving(undefined); void detail.refetch() }}>Cancelar</Button>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate(removing)}>Confirmar baja</Button>
          </div>
        </div>}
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
    </ErpDataDialogBody>
    {searching && <MovementSearch initialFilters={filters} close={closeSearch} select={(id, selection) => {
      setNotice("")
      step.reset()
      closeSearch()
      select(id, selection)
    }} />}
  </ErpDataDialog>
}

export function Component() {
  return <WebAccessGate capability="movementTypes">
    {session => <MovementTypes key={session.user.id} actions={session.capabilities.movementActions} />}
  </WebAccessGate>
}
