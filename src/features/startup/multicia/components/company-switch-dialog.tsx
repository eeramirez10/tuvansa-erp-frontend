import { useIsMutating, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useLocation } from "react-router"
import { queryClient } from "@/app/providers/query-client"
import { paths } from "@/app/router/paths"
import { getApiErrorMessage } from "@/shared/api/api-error"
import { Button } from "@/shared/ui/button"
import { selectDesktopWindows, useDesktopWindowStore } from "@/shared/ui/desktop-window-store"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog"
import { companyContextQueryOptions, companyModulePath, companiesQueryOptions, companySessionKey } from "../logic"

function waitForSaves(client: QueryClient) {
  const cache = client.getMutationCache()
  const pending = cache.findAll({ status: "pending" })
  if (!pending.length) return Promise.resolve()
  if (pending.some(mutation => mutation.state.isPaused)) {
    return Promise.reject(new Error("Hay una operación pendiente de conexión. Espera a que se complete antes de cambiar de sucursal."))
  }
  return new Promise<void>((resolve, reject) => {
    const unsubscribe = cache.subscribe(() => {
      if (client.isMutating()) return
      unsubscribe()
      if (pending.some(mutation => mutation.state.status === "error")) {
        reject(new Error("La operación en curso falló. Revisa los cambios antes de cambiar de sucursal."))
      } else {
        resolve()
      }
    })
  })
}

export function CompanySwitchDialog({ companyId, onClose }: { companyId: number; onClose: () => void }) {
  const [target, setTarget] = useState<number | null>(null)
  const { pathname } = useLocation()
  const windows = useDesktopWindowStore(selectDesktopWindows)
  const inlineDrafts = useDesktopWindowStore(state => state.inlineDrafts)
  const client = useQueryClient()
  const saving = useIsMutating({}, client) > 0
  const companies = useQuery(companiesQueryOptions, queryClient)
  const selection = useMutation({
    mutationFn: async (id: number) => {
      await Promise.all([
        queryClient.fetchQuery({ ...companyContextQueryOptions(id), staleTime: 0, networkMode: "always" }),
        waitForSaves(client),
      ])
      await client.cancelQueries()
      sessionStorage.setItem(companySessionKey, String(id))
      window.location.replace(companyModulePath(pathname) ?? paths.inventoryProducts)
    },
  }, queryClient)

  return (
    <Dialog open onOpenChange={open => { if (!open && !selection.isPending) onClose() }}>
      <DialogContent className="z-[10001]" overlayClassName="z-[10000]" showCloseButton={!selection.isPending}>
        <DialogHeader>
          <DialogTitle>Cías.</DialogTitle>
          <DialogDescription>
            {windows.length > 0 || inlineDrafts.length > 0
              ? "Al cambiar de sucursal se cerrarán las ventanas de esta pestaña y se descartarán los borradores abiertos."
              : "Selecciona la sucursal activa de esta pestaña."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-1">
          {companies.isPending && <p role="status">Cargando sucursales…</p>}
          {companies.isError && <p role="alert">{getApiErrorMessage(companies.error)}</p>}
          {companies.data?.filter(company => company.enabled).map(company => (
            <Button key={company.id} variant={company.id === target ? "secondary" : "outline"}
              disabled={company.id === companyId || selection.isPending} aria-pressed={company.id === target}
              onClick={() => { setTarget(company.id); selection.reset() }}>
              {company.alias}{company.readOnly ? " · Solo lectura" : ""}{company.id === companyId ? " · Activa" : ""}
            </Button>
          ))}
          {saving && <p role="status">Esperando a que termine la operación en curso…</p>}
          {selection.isError && <p role="alert" className="text-destructive">{getApiErrorMessage(selection.error)}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={selection.isPending} onClick={onClose}>Cancelar</Button>
          <Button disabled={target === null || selection.isPending} onClick={() => { if (target !== null) selection.mutate(target) }}>
            {selection.isPending ? "Validando sucursal…" : "Cambiar sucursal"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
