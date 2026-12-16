import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect, useState, type ReactNode } from "react"
import { Link, useLocation, useNavigate } from "react-router"
import { clearCompanyQueries, queryClient } from "@/app/providers/query-client"
import { paths } from "@/app/router/paths"
import { behaviorModules, behaviorPath, behaviorWindowId } from "@/features/general-data/behaviors/model"
import { selectInterfaceSize, selectToggleInterfaceSize, useAppStore } from "@/app/store"
import { catalogKinds, catalogLinks, typedCatalogKinds } from "@/features/general-data/catalogs/model"
import { CompanySwitchDialog } from "@/features/startup/multicia/components/company-switch-dialog"
import { companiesQueryOptions, companySessionKey, isReadOnlyCompany } from "@/features/startup/multicia/logic"
import type { CompanyContext } from "@/features/startup/multicia/model"
import { erpModuleNames } from "@/features/workspace/module-routes"
import { getApiErrorMessage } from "@/shared/api/api-error"
import { isTypingOrInDialog } from "@/shared/ui/erp-shortcuts"
import { Button } from "@/shared/ui/button"
import { selectRestoreDesktopWindow, useDesktopWindowStore } from "@/shared/ui/desktop-window-store"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/shared/ui/dropdown-menu"
import { signInPath, webSessionKey, webSessionOptions } from "../logic"
import { endWebSession } from "../services/users-service"

const moduleShortcuts = [
  ["sales-orders", paths.salesOrders],
  ["sales-invoicing", paths.salesInvoices],
  ["purchase-orders", paths.purchaseOrders],
  ["purchase-receptions", paths.purchaseReceptions],
  ["inventories", paths.inventoryProducts],
  ["accounts-receivable", paths.accountsReceivableClients],
  ["accounts-payable", paths.accountsPayableSuppliers],
  ["accounting", paths.accountingPolicies],
  ["banking", paths.bankAccounts],
] as const

export function ProscaiMenu({ company, compact, globalMenus, contextualMenus }: {
  company: CompanyContext
  compact: boolean
  globalMenus: ReactNode
  contextualMenus: ReactNode
}) {
  const navigate = useNavigate()
  const interfaceSize = useAppStore(selectInterfaceSize)
  const toggleInterfaceSize = useAppStore(selectToggleInterfaceSize)
  const restoreWindow = useDesktopWindowStore(selectRestoreDesktopWindow)
  const location = useLocation()
  const companyClient = useQueryClient()
  const session = useQuery(webSessionOptions, queryClient)
  const companies = useQuery(companiesQueryOptions, queryClient)
  const [selectingCompany, setSelectingCompany] = useState(false)
  const readOnly = isReadOnlyCompany(company)
  const canSwitchCompany = companies.data?.some(entry => entry.enabled && entry.id !== company.company.id)
  const access = readOnly ? null : session.data?.capabilities
  const logout = useMutation({
    mutationFn: endWebSession,
    onSuccess: async () => {
      sessionStorage.removeItem(companySessionKey)
      await clearCompanyQueries()
      await queryClient.cancelQueries()
      queryClient.clear()
      queryClient.setQueryData(webSessionKey, null)
      void navigate(paths.signIn, { replace: true })
    },
  }, companyClient)
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.altKey || event.metaKey || event.shiftKey || isTypingOrInDialog(event, true)) return
      if (event.key === "F10" && !event.ctrlKey && access?.generalData) {
        event.preventDefault()
        restoreWindow("general-data-company")
        void navigate(paths.generalData)
      } else if (event.ctrlKey && event.key.toLowerCase() === "u" && access?.users) {
        event.preventDefault()
        restoreWindow("general-data-users")
        void navigate(paths.users)
      }
    }
    window.addEventListener("keydown", shortcut, true)
    return () => window.removeEventListener("keydown", shortcut, true)
  }, [access, navigate, restoreWindow])

  return (
    <nav aria-label="Menús del ERP" className="flex min-h-8 flex-wrap items-center gap-1 border-b px-2">
      <div className="flex shrink-0 items-center gap-1">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>Proscai</DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-max min-w-48">
            <DropdownMenuItem disabled={!access?.generalData} render={access?.generalData ? <Link to={paths.generalData}
              onClick={() => restoreWindow("general-data-company")} /> : undefined}>
              Datos Generales<DropdownMenuShortcut>F10</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {moduleShortcuts.map(([module, path]) => (
              <DropdownMenuItem key={module} render={<Link to={path} />}>
                {erpModuleNames[module]}
              </DropdownMenuItem>
            ))}
            {compact && <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={toggleInterfaceSize}>
                {interfaceSize === "large" ? "Tamaño original" : "Ampliar interfaz"}
              </DropdownMenuItem>
            </>}
          </DropdownMenuContent>
        </DropdownMenu>
        {canSwitchCompany && <Button variant="ghost" size="sm" onClick={() => setSelectingCompany(true)}>Cías.</Button>}
        {globalMenus}
      </div>
      {contextualMenus}
      {compact && access?.generalData && (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>Datos generales</DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem disabled={!access.companyDetails}
              render={access.companyDetails ? <Link to={paths.companyDetails} onClick={() => restoreWindow("general-data-company")} /> : undefined}>Datos de la empresa</DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>Catálogos</DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem disabled={!access.movementTypes}
                  render={access.movementTypes ? <Link to={paths.movementTypes}
                    onClick={() => restoreWindow("general-data-movement-types")} /> : undefined}>Tipos de movimiento</DropdownMenuItem>
                {catalogKinds.map(kind => <DropdownMenuItem key={kind} disabled={!access.catalogs?.[kind].open}
                  render={access.catalogs?.[kind].open ? <Link to={catalogLinks[kind].path}
                    onClick={() => restoreWindow(`general-data-${kind}`)} /> : undefined}>{catalogLinks[kind].label}</DropdownMenuItem>)}
                <DropdownMenuItem disabled={!access.users}
                  render={access.users ? <Link to={paths.users} onClick={() => restoreWindow("general-data-users")} /> : undefined}>
                  Usuarios<DropdownMenuShortcut>Ctrl+U</DropdownMenuShortcut>
                </DropdownMenuItem>
                {typedCatalogKinds.map(kind => <DropdownMenuItem key={kind} disabled={!access.catalogs?.[kind]?.open}
                  render={access.catalogs?.[kind]?.open ? <Link to={catalogLinks[kind].path}
                    onClick={() => restoreWindow(`general-data-${kind}`)} /> : undefined}>{catalogLinks[kind].label}</DropdownMenuItem>)}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger disabled={!access.behaviors}>Comportamientos</DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {[{ value: undefined, label: "Todos" }, ...behaviorModules].map(({ value, label }) => (
                  <DropdownMenuItem key={label} render={<Link to={behaviorPath(value)} onClick={() => restoreWindow(behaviorWindowId)} />}>
                    {label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <div className="ml-auto flex items-center gap-2">
        <span className="text-xs" aria-label="Compañía activa">
          {company.company.alias}{readOnly ? " · Solo lectura" : ""}
        </span>
        {logout.error && <span role="alert" className="text-xs text-destructive">{getApiErrorMessage(logout.error)}</span>}
        {session.data ? <>
          <span className="text-xs text-muted-foreground">{session.data.user.name || session.data.user.identification}</span>
          <Button variant="ghost" size="sm" disabled={logout.isPending} onClick={() => logout.mutate()}>Cerrar sesión</Button>
        </> : <Button variant="ghost" size="sm" render={<Link to={signInPath(location.pathname + location.search + location.hash)} />}>Iniciar sesión</Button>}
      </div>
      {selectingCompany && <CompanySwitchDialog companyId={company.company.id} onClose={() => setSelectingCompany(false)} />}
    </nav>
  )
}
