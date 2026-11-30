import { useDesktopWindowStore } from "./desktop-window-store"

const generalDataWindow = (id: string) => id.startsWith("general-data-") && !id.includes(":")

export function isTypingOrInDialog(event: KeyboardEvent, allowGeneralDataWindow = false) {
  const target = event.target
  if (target instanceof Element) {
    if (target.closest("input, textarea, select, [contenteditable], [role=alertdialog], [role=menu], [role=listbox]")) return true
    const dialog = target.closest("[role=dialog]")
    if (dialog && !(allowGeneralDataWindow && generalDataWindow(dialog.getAttribute("data-erp-window-id") ?? ""))) return true
  }
  return useDesktopWindowStore.getState().windows.some(window =>
    !window.minimized && !(allowGeneralDataWindow && generalDataWindow(window.id)))
}
