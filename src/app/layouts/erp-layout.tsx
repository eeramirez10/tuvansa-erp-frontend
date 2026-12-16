import { QueryClientProvider, useQuery } from "@tanstack/react-query"
import { useLayoutEffect, useRef, useState } from "react"
import { useLocation, useMatch } from "react-router"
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
import { DesktopWindowArea } from "@/shared/ui/desktop-window-context"
import { DesktopWindowTaskbar } from "@/shared/ui/desktop-window-taskbar"

export function ErpLayout() {
  const id = readTabCompanyId()
  const company = useQuery({ ...companyContextQueryOptions(id ?? 0), enabled: id !== undefined }, queryClient)
  if (!company.data) return null
  return (
    <QueryClientProvider client={getCompanyQueryClient()}>
      <ActiveCompany value={company.data}>
        <CompanyLayout company={company.data} />
      </ActiveCompany>
    </QueryClientProvider>
  )
}

function CompanyLayout({ company }: { company: CompanyContext }) {
  const readOnly = isReadOnlyCompany(company)
  const { pathname } = useLocation()
  const activeModule = getErpModuleForPath(pathname)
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
          contextualMenus={!readOnly && activeModule && !globalReportModules.includes(activeModule)
            ? <ReportsMenu key={activeModule} moduleId={activeModule} />
            : null}
        />
        {!compact && <ErpModuleNavigation />}
      </header>
      <main className="@container/erp flex w-full min-w-0 flex-1 flex-col p-2">
        <DesktopWindowArea insets={compact ? windowInsets : null}>
          <PageNavigationOutlet />
        </DesktopWindowArea>
      </main>
      <DesktopWindowTaskbar ref={taskbarRef} />
    </div>
  )
}
