import { useEffect, useId } from "react"
import { useDesktopWindowStore } from "@/shared/ui/desktop-window-store"

export function useInlineDraft(open: boolean) {
  const id = useId()
  const setInlineDraft = useDesktopWindowStore(state => state.setInlineDraft)
  useEffect(() => {
    if (!open) return
    setInlineDraft(id, true)
    return () => setInlineDraft(id, false)
  }, [id, open, setInlineDraft])
}
