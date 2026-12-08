import { Skeleton } from "@/shared/ui/skeleton"

export function PageLoadingSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">Cargando página</p>
      <div aria-hidden="true" className="grid w-full min-w-0 content-start gap-3">
        <Skeleton className="h-9 w-full motion-reduce:animate-none" />
        <Skeleton className="h-16 w-full motion-reduce:animate-none" />
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-56 w-full motion-reduce:animate-none" />
          <Skeleton className="h-56 w-full motion-reduce:animate-none" />
        </div>
      </div>
    </>
  )
}
