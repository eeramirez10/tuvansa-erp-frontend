import { queryOptions } from "@tanstack/react-query"
import type { BehaviorModule } from "./model"
import { getBehaviors } from "./services/behaviors-service"

export const behaviorOptions = (module?: BehaviorModule) => queryOptions({
  queryKey: ["general-data", "behaviors", module] as const,
  queryFn: ({ signal }) => getBehaviors(module, signal),
  staleTime: 0,
  retry: false,
})
