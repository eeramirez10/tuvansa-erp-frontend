import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useRef, useState } from "react"
import { matchPath, useLocation, useNavigate, useParams, useSearchParams } from "react-router"
import { paths } from "@/app/router/paths"
import { companySessionKey } from "@/features/startup/multicia/logic"
import { useInitialPageLoading } from "@/shared/hooks/use-initial-page-loading"
import { Alert, AlertDescription } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { ErpDataDialog } from "@/shared/ui/erp-data-dialog"
import { Label } from "@/shared/ui/label"
import { PageLoadingSkeleton } from "@/shared/ui/page-loading-skeleton"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select"
import { Spinner } from "@/shared/ui/spinner"
import { AccessError } from "../users/components/directory-controls"
import { WebAccessGate } from "../users/components/web-access-gate"
import { CatalogForm } from "./components/catalog-form"
import { CatalogSearch } from "./components/catalog-search"
import { invalidateCatalogConsumers } from "./invalidate-catalog-consumers"
import { catalogDetailOptions, catalogFilter, catalogKey, catalogListOptions, catalogPath, schemaOptions } from "./logic"
import { catalogLinks, type CatalogEditor, type CatalogFilter, type CatalogKind, type CatalogRecord } from "./model"
import { stepCatalog } from "./services/catalog-service"

const movement = [["next", "Siguiente"], ["previous", "Anterior"], ["search", "Encuentra"]] as const
const add = ["create", "Alta"] as const
const edit = ["edit", "Cambio"] as const
const remove = ["remove", "Baja"] as const
const duplicate = ["duplicate", "Duplica"] as const
const maintenance: Partial<Record<CatalogKind, readonly (typeof add | typeof edit | typeof remove | typeof duplicate)[]>> = {
  units: [add, edit, remove, duplicate],
  parameters: [add, edit, remove],
  families: [add, remove, edit],
  warehouses: [add, edit],
}

function CatalogWindow({ kind }: { kind: CatalogKind }) {
  const [params] = useSearchParams()
  const { catalogId } = useParams()
  const navigate = useNavigate()
  const cache = useQueryClient()
  const companyId = Number(sessionStorage.getItem(companySessionKey) ?? "1")
  const [editor, setEditor] = useState<CatalogEditor>()
  const [searching, setSearching] = useState(false)
  const [notice, setNotice] = useState("")
  const searchButton = useRef<HTMLButtonElement>(null)
  const startButton = useRef<HTMLButtonElement | null>(null)
  const parsedId = catalogId === undefined ? null : Number(catalogId)
  const valid = catalogId === undefined || (/^[1-9]\d*$/.test(catalogId) && Number.isSafeInteger(parsedId))
  const query = useQuery(schemaOptions(kind, companyId))
  const schema = query.data
  const filters = catalogFilter(kind, params, companyId)
  const detail = useQuery({ ...catalogDetailOptions(kind, parsedId, filters), enabled: Boolean(schema) && valid })
  const pageLoading = useInitialPageLoading(query.isPending || (Boolean(schema) && valid && detail.isPending))
  const record = detail.isError ? undefined : detail.data ?? undefined
  const group = filters.group ?? record?.group ?? schema?.defaultGroup
  const module = filters.module ?? (kind === "parameters" ? Number(record?.fields.AGTIPO ?? 0) : undefined)
  const scope: CatalogFilter = { ...filters, group, module }
  const permissions = schema?.permissions
  const familyList = useQuery({
    ...catalogListOptions(kind, { ...scope, limit: 25, offset: 0 }),
    enabled: kind === "families" && Boolean(permissions?.actions.search),
  })
  const localRecord = kind !== "warehouses" || record?.company === companyId
  const select = (id?: number, next = scope) => void navigate(catalogPath(kind, id, next))
  const step = useMutation({
    mutationFn: ({ id, direction }: { id: number; direction: "next" | "previous" }) => stepCatalog(kind, id, direction, scope),
    onSuccess: next => {
      if (next) {
        cache.setQueryData(catalogDetailOptions(kind, next.id, scope).queryKey, next)
        select(next.id)
      } else {
        void detail.refetch()
      }
    },
  })
  const blocked = Boolean(editor) || searching || step.isPending
  const closeSearch = () => {
    setSearching(false)
    requestAnimationFrame(() => searchButton.current?.focus())
  }
  const cancel = () => {
    setEditor(undefined)
    requestAnimationFrame(() => startButton.current?.focus())
  }
  const saved = (updated: CatalogRecord) => {
    cancel()
    setNotice(updated.deleted ? "Registro dado de baja." : "Registro guardado.")
    void cache.invalidateQueries({ queryKey: catalogKey(kind) })
    void invalidateCatalogConsumers(cache, kind)
    select(updated.deleted ? undefined : updated.id, { ...scope, search: undefined })
  }
  if (pageLoading) return <PageLoadingSkeleton />

  const actions = <div className="rounded-md border bg-card">
    <h3 className="border-b bg-primary/10 px-2 py-1.5 text-xs font-semibold text-primary">Acciones</h3>
    <div className={kind === "units" ? "flex flex-wrap gap-1 p-2" : "flex flex-wrap gap-1 p-2 @2xl:grid"}>
      {movement.map(([action, label]) => <Button key={action} type="button" variant="outline"
        ref={action === "search" ? searchButton : undefined}
        disabled={blocked || !permissions?.actions[action] || (action === "previous" && !record?.hasPrevious) ||
          (action === "next" && !record?.hasNext)}
        onClick={() => {
          setNotice("")
          if (action === "search") setSearching(true)
          else if (record) step.mutate({ id: record.id, direction: action })
        }}>{label}</Button>)}
      {(maintenance[kind] ?? [add, edit]).map(([action, label]) => <Button key={action} type="button" variant="outline"
        disabled={blocked || !permissions?.actions[action] || (action !== "create" && (!record || !localRecord))}
        onClick={event => {
          setNotice("")
          startButton.current = event.currentTarget
          if (action === "create") setEditor({ mode: "create" })
          else if (record) setEditor({ mode: action, record })
        }}>{label}</Button>)}
    </div>
  </div>

  return <ErpDataDialog windowId={`general-data-${kind}`} title={catalogLinks[kind].label} description="Consulta y mantenimiento del catálogo"
    keepMounted primary defaultWidth={kind === "units" ? 840 : 900} defaultHeight={625} fillHeight
    onOpenChange={() => void navigate(paths.generalData)}>
    <div className="@container grid content-start gap-2 p-2 text-xs">
      {query.isPending && <p role="status"><Spinner /> Consultando catálogo</p>}
      {query.error && <AccessError error={query.error} retry={() => void query.refetch()} />}
      {schema && <div className={kind === "units" ? "grid gap-2" : "grid gap-2 @2xl:grid-cols-[11rem_minmax(0,1fr)]"}>
        {kind !== "units" && <aside className="grid content-start gap-2">
          {schema.groups.length > 0 && <div className="grid gap-2 rounded-md border bg-card p-2">
            {schema.modules.length > 0 && <div className="grid gap-1">
              <Label htmlFor="catalog-module">Módulos</Label>
              <Select<number> value={module ?? 0} items={schema.modules.map((label, value) => ({ label, value }))}
                disabled={blocked} onValueChange={value => {
                  if (value !== null) { setNotice(""); select(undefined, { ...scope, module: value, search: undefined }) }
                }}>
                <SelectTrigger id="catalog-module" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{schema.modules.map((label, value) => <SelectItem key={value} value={value}
                  disabled={value !== 0 && !permissions?.modules[value]}>{label}</SelectItem>)}</SelectContent>
              </Select>
            </div>}
            <div className="grid gap-1">
              <Label htmlFor="catalog-group">{kind === "parameters" ? "Grupo de parámetro" : "Grupo de familia"}</Label>
              <Select value={group ?? null} disabled={blocked} items={schema.groups.map(({ code, label }) => ({ value: code, label }))}
                onValueChange={value => {
                  if (value !== null) { setNotice(""); select(undefined, { ...scope, group: value, search: undefined }) }
                }}>
                <SelectTrigger id="catalog-group" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{schema.groups.map(item => <SelectItem value={item.code} key={item.code}
                  disabled={item.code !== schema.defaultGroup && !permissions?.groups[item.code]}>
                  {item.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>}
          {familyList.data && familyList.data.total > 0 && <div className="max-h-48 overflow-auto rounded-md border bg-card">
            <h3 className="sticky top-0 border-b bg-card px-2 py-1 font-medium">Código y nombre</h3>
            <ul className="space-y-0.5 p-1">
              {familyList.data.items.map(row => <li key={row.id}>
                <Button type="button" variant={row.id === record?.id ? "secondary" : "ghost"} className="w-full justify-start"
                  disabled={blocked} onClick={() => { setNotice(""); select(row.id) }}>
                  <span>{row.code}</span><span className="truncate">{row.description}</span>
                </Button>
              </li>)}
            </ul>
          </div>}
          {actions}
        </aside>}
        <div className="grid min-w-0 content-start gap-2">
          {!valid && <Alert variant="destructive"><AlertDescription>El identificador del registro es inválido.</AlertDescription></Alert>}
          {valid && (detail.isPending || step.isPending) && <p role="status"><Spinner /> Consultando ficha</p>}
          {detail.error && <AccessError error={detail.error} retry={() => void detail.refetch()} />}
          {step.error && <AccessError error={step.error} retry={() => { if (step.variables) step.mutate(step.variables) }} />}
          {notice && <p role="status" className="text-primary">{notice}</p>}
          {detail.data === null && !editor && <p role="status">El grupo no tiene registros.</p>}
          {kind === "warehouses" && record?.company === 0 && <p className="text-muted-foreground">Almacén compartido</p>}
          {(record || editor) && <CatalogForm key={editor ? editor.mode : `${record?.id}-${record?.revision}`}
            kind={kind} schema={schema} record={record} editor={editor} filter={scope} saved={saved} cancel={cancel}
            reload={() => { cancel(); void detail.refetch() }} />}
        </div>
        {kind === "units" && actions}
      </div>}
    </div>
    {searching && <CatalogSearch kind={kind} filter={scope} close={closeSearch}
      select={(row, filter) => { closeSearch(); select(row.id, filter) }} />}
  </ErpDataDialog>
}

export function Component() {
  const { pathname } = useLocation()
  const kind = (Object.keys(catalogLinks) as CatalogKind[]).find(key =>
    matchPath(catalogLinks[key].path + "/:catalogId?", pathname))
  if (!kind) return null
  return <WebAccessGate capability="generalData">
    {session => session.capabilities.catalogs?.[kind]?.open
      ? <CatalogWindow key={kind} kind={kind} />
      : <Alert variant="destructive"><AlertDescription>Tu usuario no tiene permiso para abrir esta opción.</AlertDescription></Alert>}
  </WebAccessGate>
}

