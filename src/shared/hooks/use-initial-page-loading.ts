import { useState } from "react"

export function useInitialPageLoading(pending: boolean) {
  const [initial, setInitial] = useState(true)

  // Keep later changes to query keys under the page's local loading indicator.
  if (initial && !pending) setInitial(false)

  return initial && pending
}
