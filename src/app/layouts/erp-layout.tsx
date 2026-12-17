import { QueryClientProvider, useQuery } from "@tanstack/react-query"
import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react"
import { Link, useLocation, useMatch, useNavigate } from "react-router"
import { getCompanyQueryClient, queryClient } from "@/app/providers/query-client"
import { PageNavigationOutlet } from "@/app/router/page-navigation-outlet"
import { paths } from "@/app/router/paths"
import { ProscaiMenu } from "@/features/general-data/users/components/proscai-menu"
import { ActiveCompany } from "@/features/startup/multicia/active-company"
import { companyContextQueryOptions, isReadOnlyCompany } from "@/features/startup/multicia/logic"
import type { CompanyContext } from "@/features/startup/multicia/model"

import { ErpModuleNavigation } from "@/features/workspace/components/erp-module-navigation"
import { ReportsMenu } from "@/features/reports/components/reports-menu"
import { globalReportModules } from "@/features/reports/model"
import { getErpModuleForPath } from "@/features/workspace/module-routes"
import { readTabCompanyId } from "@/shared/api/company-storage"
import { notifications } from "@/shared/notifications/notifications"
import { Button } from "@/shared/ui/button"
import { DesktopWindowArea, DesktopWindowIdentity, useDesktopWindowCollection } from "@/shared/ui/desktop-window-context"
import { DesktopWindowTaskbar } from "@/shared/ui/desktop-window-taskbar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/shared/ui/dropdown-menu"

const InvoiceFromOrderDialog = lazy(() => import("@/features/sales/invoicing/components/invoice-from-order-dialog")
  .then(({ InvoiceFromOrderDialog }) => ({ default: InvoiceFromOrderDialog })))
const invoiceFromOrderWindowId = "invoices:from-order"

export function ErpLayout() {
  const id = readTabCompanyId()
  const company = useQuery({ ...companyContextQueryOptions(id ?? 0), enabled: id !== undefined }, queryClient)
  if (!company.data) return null
  return (
    <QueryClientProvider client={getCompanyQueryClient()}>
      <ActiveCompany value={company.data}>
        <CompanyLayout key={company.data.company.id} company={company.data} />
      </ActiveCompany>
    </QueryClientProvider>
  )
}

function CompanyLayout({ company }: { company: CompanyContext }) {
  const readOnly = isReadOnlyCompany(company)
  const { pathname } = useLocation()
  const activeModule = getErpModuleForPath(pathname)
  const showInvoiceMenu = activeModule === "sales-orders" || activeModule === "sales-invoicing"
  const canInvoiceFromOrder = !readOnly && company.company.id === 1
  const navigate = useNavigate()
  const { windows, openWindow, closeWindow } = useDesktopWindowCollection<null>()
  const openInvoiceFromOrder = () => {
    if (canInvoiceFromOrder) openWindow(invoiceFromOrderWindowId, null)
  }
  const closeInvoiceFromOrder = () => closeWindow(invoiceFromOrderWindowId)
  const compact = Boolean(useMatch(`${paths.generalData}/*`))
  const headerRef = useRef<HTMLElement>(null)
  const taskbarRef = useRef<HTMLDivElement>(null)
  const [windowInsets, setWindowInsets] = useState({ top: 0, bottom: 0 })

  useLayoutEffect(() => {
    const header = headerRef.current
    const taskbar = taskbarRef.current
    if (!compact || !header || !taskbar) return

    // offsetHeight uses the same unscaled units as the desktop window positions.
    const measure = () => {
      const top = header.offsetHeight
      const bottom = taskbar.offsetHeight
      setWindowInsets(previous =>
        previous.top === top && previous.bottom === bottom ? previous : { top, bottom },
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(header, { box: "border-box" })
    observer.observe(taskbar, { box: "border-box" })
    return () => observer.disconnect()
  }, [compact])

  return (
    <div className="flex min-h-svh w-full min-w-0 flex-col bg-muted/30">
      <header
        ref={headerRef}
        className={`top-0 z-10 min-w-0 border-b bg-background/95 backdrop-blur ${compact ? "sticky" : "lg:sticky"}`}
      >
        <ProscaiMenu
          company={company}
          compact={compact}
          globalMenus={!readOnly && !compact && globalReportModules.map(moduleId => <ReportsMenu key={moduleId} moduleId={moduleId} />)}
          contextualMenus={<>
            {showInvoiceMenu && (
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>Facturación</DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuItem render={<Link to={paths.salesInvoices} />}>Factura</DropdownMenuItem>
                  <DropdownMenuItem disabled={!canInvoiceFromOrder} onClick={openInvoiceFromOrder}>Facturar de pedido</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            {!readOnly && activeModule && !globalReportModules.includes(activeModule) &&
              <ReportsMenu key={activeModule} moduleId={activeModule} />}
          </>}
        />
        {!compact && <ErpModuleNavigation />}
      </header>
      <main className="@container/erp flex w-full min-w-0 flex-1 flex-col p-2">
        <DesktopWindowArea insets={compact ? windowInsets : null}>
          <PageNavigationOutlet outletContext={openInvoiceFromOrder} />
          {windows.length > 0 && (
            <DesktopWindowIdentity id={invoiceFromOrderWindowId}>
              <Suspense fallback={null}>
                <InvoiceFromOrderDialog onClose={closeInvoiceFromOrder} onCreated={({ invoice, orderComplete }) => {
                  closeInvoiceFromOrder()
                  notifications.success(`Remisión ${invoice.number} registrada`, {
                    description: orderComplete ? "El pedido quedó surtido." : "El pedido conserva partidas por surtir.",
                  })
                  void navigate(paths.salesInvoice(invoice.id))
                }} />
              </Suspense>
            </DesktopWindowIdentity>
          )}
        </DesktopWindowArea>
      </main>
      <DesktopWindowTaskbar ref={taskbarRef} />
    </div>
  )
}
