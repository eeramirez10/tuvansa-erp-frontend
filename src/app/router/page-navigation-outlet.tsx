import { Activity, Suspense, useEffect, useState } from "react"
import { Outlet, useLocation, useNavigation } from "react-router"

import { RouteLoadingFallback } from "@/app/router/route-loading-fallback"
import { PageLoadingSkeleton } from "@/shared/ui/page-loading-skeleton"

const navigationDelayMs = 150

export function PageNavigationOutlet({ standalone = false, outletContext }: { standalone?: boolean; outletContext?: unknown }) {
  const current = useLocation()
  const navigation = useNavigation()
  const pending = navigation.state === "loading" &&
    navigation.location.pathname !== current.pathname
  const [delayElapsed, setDelayElapsed] = useState(false)

  if (!pending && delayElapsed) setDelayElapsed(false)
  useEffect(() => {
    if (!pending) return
    const timer = window.setTimeout(() => setDelayElapsed(true), navigationDelayMs)
    return () => window.clearTimeout(timer)
  }, [pending])

  const loading = pending && delayElapsed
  const fallback = standalone ? <RouteLoadingFallback /> : <PageLoadingSkeleton />

  return (
    <>
      {loading && fallback}
      <Activity mode={loading ? "hidden" : "visible"}>
        <Suspense fallback={fallback}>
          <Outlet context={outletContext} />
        </Suspense>
      </Activity>
    </>
  )
}
