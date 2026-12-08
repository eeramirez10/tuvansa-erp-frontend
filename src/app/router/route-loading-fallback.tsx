import { PageLoadingSkeleton } from "@/shared/ui/page-loading-skeleton"

export function RouteLoadingFallback() {
  return (
    <main className="min-h-svh bg-background p-4">
      <PageLoadingSkeleton />
    </main>
  )
}
