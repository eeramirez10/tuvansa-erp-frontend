import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useRef, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router"
import { queryClient as sessionClient } from "@/app/providers/query-client"
import { paths } from "@/app/router/paths"
import { useInitialPageLoading } from "@/shared/hooks/use-initial-page-loading"
import { Button } from "@/shared/ui/button"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/shared/ui/alert-dialog"
import { ErpDataDialog, ErpDataDialogBody } from "@/shared/ui/erp-data-dialog"
import { PageLoadingSkeleton } from "@/shared/ui/page-loading-skeleton"
import { Spinner } from "@/shared/ui/spinner"
import { initialDirectoryFilters, readUserFilters, userDetailOptions, userDirectoryKey, userPath, webSessionKey } from "../logic"
import { groupIds, type DirectoryDirection, type DirectoryPosition, type DirectoryUserDetail, type SavedDirectoryUser, type WebSession } from "../model"
import { adjacentUser, edgeUser, removeUser } from "../services/users-service"
import { AccessError } from "./directory-controls"
import { GroupPermissions } from "./group-permissions"
import { UserActivation } from "./user-activation"
import { UserEditor } from "./user-editor"
import { UserSearchDialog } from "./user-search-dialog"

type Editor = { mode: "create"; anchor?: string } | { mode: "edit"; anchor: string; user: DirectoryUserDetail }
type Overlay = "search" | "permissions" | "activation"

export function UserDirectory({ actions }: { actions: WebSession["capabilities"]["userActions"] }) {
  const { userId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const searchButton = useRef<HTMLButtonElement>(null)
  const filters = userId ? readUserFilters(params) : initialDirectoryFilters
  const [draft, setEditor] = useState<Editor | null>(null)
  const editor = draft && draft.anchor === userId ? draft : null
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const [confirmRemoval, setConfirmRemoval] = useState(false)
  const [notice, setNotice] = useState("")
  const detail = useQuery({ ...userDetailOptions(userId ?? "", filters), enabled: Boolean(userId) })
  const user = detail.data ?? null
  const detailBusy = Boolean(userId) && detail.isPending
  const pageLoading = useInitialPageLoading(detailBusy)
  const navigation = useMutation({
    mutationFn: (direction: DirectoryDirection) => userId ? adjacentUser(filters, userId, direction) : edgeUser(direction),
    onSuccess: (result, direction) => {
      const item = result.items[0]
      if (item) {
        void navigate(userPath(item.id, filters))
        setNotice("")
      } else {
        setNotice(direction === "previous" ? "No hay usuarios anteriores." : "No hay más usuarios.")
        if (userId) void detail.refetch()
      }
    },
  })
  const removal = useMutation({
    mutationFn: removeUser,
    onSuccess: record => { saved(record); setNotice("Usuario dado de baja.") },
  })

  function closeSearch() {
    setOverlay(null)
    requestAnimationFrame(() => searchButton.current?.focus())
  }

  function selectUser(id: string, selectedPosition: DirectoryPosition) {
    void navigate(userPath(id, selectedPosition.filters))
    setNotice("")
    navigation.reset()
    closeSearch()
  }

  function refreshAccess() {
    void queryClient.invalidateQueries({ queryKey: userDirectoryKey })
    void sessionClient.invalidateQueries({ queryKey: webSessionKey })
  }

  function saved(record: SavedDirectoryUser) {
    const previous = editor?.mode === "edit" ? editor.user : user
    queryClient.setQueryData(userDetailOptions(record.id).queryKey, {
      ...record,
      legacyDetails: previous?.legacyDetails ?? null,
      activationExpiresAt: record.effectiveActive ? previous?.activationExpiresAt ?? null : null,
    })
    void navigate(userPath(record.id))
    setNotice(editor?.mode === "create" ? "Usuario creado." : "Cambios guardados.")
    setEditor(null)
    refreshAccess()
  }

  const busy = Boolean(overlay) || navigation.isPending || detailBusy || removal.isPending || confirmRemoval
  const editing = editor !== null
  const editable = !busy && !editing
  const record = editor?.mode === "edit" ? editor.user : editor?.mode === "create" ? null : user
  const position = user?.position
  const previousAvailable = !userId || (Boolean(user) && (position === undefined || (position.index ?? 0) > 0))
  const nextAvailable = !userId || (Boolean(user) && (position === undefined || (position.index !== null && position.index + 1 < position.total)))
  const searchFilters = { ...filters, offset: Math.floor((position?.index ?? 0) / filters.limit) * filters.limit }
  const activeGroup = user && groupIds.includes(user.group) ? user.group : 0

  if (pageLoading) return <PageLoadingSkeleton />

  return (
    <ErpDataDialog title="Usuarios" description="Ficha y permisos de usuarios" windowId="general-data-users"
      defaultWidth={900} defaultHeight={640} fillHeight keepMounted primary
      onOpenChange={open => { if (!open) void navigate(paths.generalData) }}>
      <ErpDataDialogBody className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto bg-card p-3 text-xs @md/dialog:grid-cols-[9rem_minmax(0,1fr)] @md/dialog:content-stretch @md/dialog:overflow-hidden">
        <aside aria-label="Acciones de usuarios" className="self-start rounded-md border bg-muted/25 @md/dialog:max-h-full @md/dialog:overflow-y-auto">
          <h2 className="rounded-t-md border-b bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">Acciones</h2>
          <div className="grid grid-cols-2 gap-1.5 p-2 @md/dialog:grid-cols-1">
            <Button variant="outline" disabled={!editable || !nextAvailable} onClick={() => navigation.mutate("next")}>Siguiente</Button>
            <Button variant="outline" disabled={!editable || !previousAvailable} onClick={() => navigation.mutate("previous")}>Anterior</Button>
            <Button ref={searchButton} variant="outline" disabled={!editable} onClick={() => setOverlay("search")}>Encuentra</Button>
            <Button disabled={!editable || !actions.create} onClick={() => { setNotice(""); setEditor({ mode: "create", anchor: userId }) }}>Alta</Button>
            {user && userId && <Button variant="outline" disabled={!editable || !actions.edit}
              onClick={() => { setNotice(""); setEditor({ mode: "edit", anchor: userId, user }) }}>Cambio</Button>}
            {user && <Button variant="outline" disabled={!editable || !actions.remove || !user.effectiveActive}
              onClick={() => { removal.reset(); setConfirmRemoval(true) }}>Eliminar</Button>}
          </div>
          {user && <div className="grid gap-1.5 border-t p-2">
            <Button variant="outline" disabled aria-describedby="user-fingerprints-status">Huellas digitales</Button>
            <p id="user-fingerprints-status" className="px-1 text-xs text-muted-foreground">Requiere la integración con un lector de huellas.</p>
            <Button variant="outline" disabled={!editable || !actions.activation || !user.effectiveActive}
              onClick={() => setOverlay("activation")}>{user.configured ? "Reinicia Clave" : "Activar"}</Button>
            <Button variant="outline" disabled aria-describedby="user-pos-status">Accesos POS</Button>
            <p id="user-pos-status" className="px-1 text-xs text-muted-foreground">Requiere la integración con Punto de Venta.</p>
          </div>}
        </aside>
        <div className="grid min-h-0 min-w-0 content-start gap-3 @md/dialog:overflow-y-auto @md/dialog:pr-2">
          {(detailBusy || navigation.isPending) && <p role="status" className="flex items-center gap-2"><Spinner />Consultando usuario</p>}
          {detail.isError && <AccessError error={detail.error} retry={() => void detail.refetch()} />}
          {navigation.error && <AccessError error={navigation.error} />}
          {removal.error && <AccessError error={removal.error} />}
          {notice && <p role="status" className="text-xs font-medium text-primary">{notice}</p>}
          {(!detailBusy || editing) && (
            <UserEditor key={editor ? `${editor.mode}:${record?.id ?? ""}` : `view:${record?.id ?? ""}:${record?.revision ?? 0}`}
              user={record} mode={editor?.mode ?? "view"} busy={busy} canRemove={actions.remove} onSaved={saved}
              onCancel={() => setEditor(null)}
              onReload={() => { setEditor(null); void detail.refetch() }}
              onPermissions={() => setOverlay("permissions")} />
          )}
        </div>
      </ErpDataDialogBody>
      <AlertDialog open={confirmRemoval} onOpenChange={setConfirmRemoval}>
        <AlertDialogContent className="z-[10001]" overlayClassName="z-[10001]">
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar usuario web</AlertDialogTitle>
            <AlertDialogDescription>La baja de {user?.identification} deshabilitará su acceso y cerrará sus sesiones web.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => {
              setConfirmRemoval(false)
              if (user) removal.mutate(user)
            }}>Dar de baja</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {overlay === "search" && <UserSearchDialog initialFilters={searchFilters} close={closeSearch} select={selectUser} />}
      {overlay === "activation" && user && <UserActivation user={user}
        onClose={changed => {
          setOverlay(null)
          if (changed) refreshAccess()
        }} />}
      {overlay === "permissions" && (
        <ErpDataDialog title="Permisos por grupo" description={user?.identification ?? "Usuarios"}
          defaultWidth={950} defaultHeight={600} fillHeight onOpenChange={open => { if (!open) setOverlay(null) }}>
          <ErpDataDialogBody className="min-h-0 flex-1 overflow-auto">
            <GroupPermissions initialGroup={activeGroup} />
            <div className="mt-3 flex justify-end"><Button variant="outline" onClick={() => setOverlay(null)}>Cerrar</Button></div>
          </ErpDataDialogBody>
        </ErpDataDialog>
      )}
    </ErpDataDialog>
  )
}
