import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react"
import { createPortal } from "react-dom"
import { Rnd } from "react-rnd"

import { selectInterfaceSize, useAppStore } from "@/app/store"
import { Button } from "@/shared/ui/button"
import { useDesktopWindowId, useDesktopWindowInsets } from "@/shared/ui/desktop-window-context"
import {
  selectFocusDesktopWindow,
  selectMinimizeDesktopWindow,
  selectRegisterDesktopWindow,
  selectToggleMaximizeDesktopWindow,
  selectUnregisterDesktopWindow,
  useDesktopWindowStore,
} from "@/shared/ui/desktop-window-store"
import { cn } from "@/shared/utils/cn"

let nextWindowOffset = 0
const viewportMargin = 12
const taskbarClearance = 40

function readViewport() {
  const { clientWidth, clientHeight } = document.documentElement
  return { width: clientWidth, height: clientHeight }
}

type ErpDataDialogProps = {
  title: string
  description: string
  onOpenChange: (open: boolean) => void
  children: ReactNode
  className?: string
  defaultHeight?: number | "auto"
  defaultWidth?: number
  fillHeight?: boolean
  keepMounted?: boolean
  primary?: boolean
  tone?: "inventory" | "receivable" | "payable" | "sales" | "banking"
  windowId?: string
}

export function ErpDataDialog({
  title,
  description,
  onOpenChange,
  children,
  className,
  defaultHeight = "auto",
  defaultWidth = 736,
  fillHeight = false,
  keepMounted = false,
  primary = false,
  tone = "inventory",
  windowId: providedWindowId,
}: ErpDataDialogProps) {
  const generatedWindowId = useId()
  const interfaceSize = useAppStore(selectInterfaceSize)
  const interfaceScale = interfaceSize === "large" ? 1.2 : 1
  const insets = useDesktopWindowInsets()
  const compact = insets !== null
  const minY = compact ? 0 : viewportMargin
  const areaTop = insets ? insets.top + viewportMargin : 0
  const areaBottom = insets ? Math.max(taskbarClearance, insets.bottom + 1) : taskbarClearance
  const [viewport, setViewport] = useState(readViewport)
  const availableWidth = viewport.width / interfaceScale - viewportMargin * 2
  const availableHeight = Math.max(0, viewport.height / interfaceScale - areaTop - minY - areaBottom)
  const defaultWindowWidth = Math.min(defaultWidth, availableWidth)
  const windowId = useDesktopWindowId(
    providedWindowId ?? `erp-window-${generatedWindowId}`,
  )
  const descriptionId = useId()
  const titleId = useId()
  const registerWindow = useDesktopWindowStore(selectRegisterDesktopWindow)
  const unregisterWindow = useDesktopWindowStore(selectUnregisterDesktopWindow)
  const focusWindow = useDesktopWindowStore(selectFocusDesktopWindow)
  const minimizeWindow = useDesktopWindowStore(selectMinimizeDesktopWindow)
  const toggleMaximizeWindow = useDesktopWindowStore(
    selectToggleMaximizeDesktopWindow,
  )
  const windowState = useDesktopWindowStore((state) =>
    state.windows.find((window) => window.id === windowId),
  )
  const [position, setPosition] = useState(() => {
    if (compact && primary) {
      return { x: viewportMargin + (availableWidth - defaultWindowWidth) / 2, y: minY }
    }
    const offset = (nextWindowOffset++ % 7) * 24
    return {
      x: viewportMargin + (availableWidth - defaultWindowWidth) / 2 + offset,
      y: 80 + offset - (compact ? viewportMargin : 0),
    }
  })
  const [size, setSize] = useState<{
    width: number
    height: number
  } | null>(null)
  const [measuredHeight, setMeasuredHeight] = useState(0)
  const rndRef = useRef<Rnd>(null)
  const minimized = windowState?.minimized ?? false
  const maximized = windowState?.maximized ?? false

  useEffect(() => {
    const updateViewport = () => {
      const next = readViewport()
      setViewport(previous => previous.width === next.width && previous.height === next.height ? previous : next)
    }
    const observer = new ResizeObserver(updateViewport)
    observer.observe(document.documentElement)
    window.addEventListener("resize", updateViewport)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", updateViewport)
    }
  }, [])

  useLayoutEffect(() => {
    const element = rndRef.current?.getSelfElement()
    if (!element || minimized || maximized) return

    const measure = () => setMeasuredHeight(element.offsetHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [availableWidth, availableHeight, minimized, maximized])

  useEffect(() => {
    registerWindow(windowId, title)
    focusWindow(windowId)
    return () => unregisterWindow(windowId)
  }, [focusWindow, registerWindow, title, unregisterWindow, windowId])

  if (minimized && !keepMounted) return null

  const width = Math.min(size?.width ?? defaultWidth, availableWidth)
  const preferredHeight = size?.height ?? defaultHeight
  const height = preferredHeight === "auto"
    ? "auto"
    : Math.min(preferredHeight, availableHeight)
  const fittedHeight = height === "auto" ? Math.min(measuredHeight, availableHeight) : height
  const fittedPosition = {
    x: Math.max(viewportMargin, Math.min(position.x, viewportMargin + availableWidth - width)),
    y: Math.max(minY, Math.min(position.y, minY + availableHeight - fittedHeight)),
  }
  const toggleMaximized = () => toggleMaximizeWindow(windowId)
  const focusFromWindowEvent = (event: { target: EventTarget | null }) => {
    // A subdialog's portal also bubbles events through the parent dialog's React tree.
    if (!(event.target instanceof Node) || !rndRef.current?.getSelfElement()?.contains(event.target)) {
      return false
    }
    focusWindow(windowId)
  }
  const toneClasses =
    tone === "banking"
      ? "border-module-banking/70"
      : tone === "payable"
        ? "border-module-payable/70"
        : tone === "receivable"
          ? "border-module-receivable/70"
          : tone === "sales"
            ? "border-module-sales/70"
            : "border-module-inventory/70"
  const keyboardAction = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (tone !== "sales" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    const target = event.target as HTMLElement
    const enabledButtons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"))
    const label = (button: HTMLButtonElement) => (button.textContent ?? "").replace(/[✓✔×]/gu, "").trim().toUpperCase()
    if (event.key === "Escape") {
      event.preventDefault(); event.stopPropagation()
      const cancel = enabledButtons.find(button => label(button) === "CANCELAR")
      if (cancel) cancel.click()
      else onOpenChange(false)
      return
    }
    if (event.key !== "Enter" || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target.isContentEditable || target instanceof HTMLButtonElement || target.closest("form")) return
    const accept = enabledButtons.find(button => label(button) === "OK")
    if (accept) { event.preventDefault(); event.stopPropagation(); accept.click() }
  }

  return createPortal(
    <div
      hidden={minimized}
      className="pointer-events-none fixed inset-0"
      style={{
        zIndex: windowState?.zIndex ?? 100,
        top: compact ? areaTop : undefined,
        bottom: compact ? areaBottom : undefined,
      }}
    >
      <Rnd
        ref={rndRef}
        bounds="parent"
        cancel=".erp-window-controls"
        className={cn(
          "pointer-events-auto flex-col overflow-hidden rounded-sm border bg-muted text-[9px]/none shadow-2xl [font-family:Tahoma,'Segoe_UI',sans-serif]",
          toneClasses,
          className,
          "!max-w-none",
        )}
        disableDragging={maximized}
        dragHandleClassName="erp-window-drag-handle"
        enableResizing={!maximized}
        maxHeight={availableHeight}
        maxWidth={availableWidth}
        minHeight={Math.min(120, availableHeight)}
        minWidth={Math.min(320, availableWidth)}
        onDragStart={focusFromWindowEvent}
        onDragStop={(_, data) => setPosition({ x: data.x, y: data.y })}
        onMouseDown={focusFromWindowEvent}
        onResizeStart={() => focusWindow(windowId)}
        onResizeStop={(_, __, element, ___, nextPosition) => {
          setPosition(nextPosition)
          setSize({ width: element.offsetWidth, height: element.offsetHeight })
        }}
        position={maximized ? { x: viewportMargin, y: minY } : fittedPosition}
        scale={interfaceScale}
        size={
          maximized
            ? {
                width: availableWidth,
                height: availableHeight,
              }
            : { width, height }
        }
        style={{ display: "flex", maxHeight: availableHeight }}
      >
        <section
          aria-describedby={descriptionId}
          aria-labelledby={titleId}
          data-erp-window-id={windowId}
          className="flex min-h-0 flex-1 flex-col"
          onKeyDown={keyboardAction}
          role="dialog"
        >
          <header
            className={cn(
              "erp-window-drag-handle flex h-7 shrink-0 cursor-move items-center justify-between border-b bg-gradient-to-b px-1.5 select-none",
              tone === "banking"
                ? "border-module-banking/50 from-module-banking/35 to-module-banking/15"
                : tone === "payable"
                  ? "border-module-payable/50 from-module-payable/35 to-module-payable/15"
                  : tone === "receivable"
                    ? "border-module-receivable/50 from-module-receivable/35 to-module-receivable/15"
                    : tone === "sales"
                      ? "border-module-sales/50 from-module-sales/35 to-module-sales/15"
                      : "border-module-inventory/50 from-module-inventory/35 to-module-inventory/15",
            )}
            onDoubleClick={toggleMaximized}
          >
            <h2 className="truncate text-[10px] font-normal" id={titleId}>
              {title}
            </h2>
            <div className="erp-window-controls flex items-center gap-0.5">
              <Button
                aria-label="Minimizar"
                className="h-4.5 w-7 border-foreground/25 bg-background/55 p-0 text-[11px]"
                onClick={() => minimizeWindow(windowId)}
                title="Minimizar"
                type="button"
                variant="outline"
              >
                <span aria-hidden className="-translate-y-0.5">—</span>
              </Button>
              <Button
                aria-label={maximized ? "Restaurar" : "Maximizar"}
                className="h-4.5 w-7 border-foreground/25 bg-background/55 p-0 text-[10px]"
                onClick={toggleMaximized}
                title={maximized ? "Restaurar" : "Maximizar"}
                type="button"
                variant="outline"
              >
                <span aria-hidden>{maximized ? "❐" : "□"}</span>
              </Button>
              <Button
                aria-label="Cerrar"
                className="h-4.5 w-7 border-destructive/50 bg-destructive/80 p-0 text-[12px] text-white hover:bg-destructive"
                onClick={() => onOpenChange(false)}
                title="Cerrar"
                type="button"
                variant="destructive"
              >
                <span aria-hidden>×</span>
              </Button>
            </div>
          </header>

          <p className="sr-only" id={descriptionId}>
            {description}
          </p>

          <div className={cn("@container/dialog flex min-h-0 min-w-0 flex-1 flex-col overflow-auto", fillHeight && "h-full")}>
            {children}
          </div>
        </section>
      </Rnd>
    </div>,
    document.body,
  )
}

export function ErpDataDialogBody({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "min-w-0 bg-muted p-1.5 [font-family:Tahoma,'Segoe_UI',sans-serif]",
        className,
      )}
      {...props}
    />
  )
}

type ErpDataTableViewportProps = ComponentProps<"div"> & {
  axes?: "xy" | "x" | "y" | "none"
}

export function ErpDataTableViewport({
  axes = "xy",
  className,
  ...props
}: ErpDataTableViewportProps) {
  const overflowClass =
    axes === "none"
      ? "overflow-hidden"
      : axes === "x"
      ? "overflow-x-scroll overflow-y-hidden"
      : axes === "y"
        ? "overflow-x-hidden overflow-y-scroll"
        : "overflow-scroll"

  return (
    <div
      className={cn(
        "w-full min-w-0 max-w-full border border-input bg-background shadow-inner [scrollbar-color:var(--border)_var(--muted)] [scrollbar-width:auto]",
        overflowClass,
        className,
      )}
      {...props}
    />
  )
}

type ErpDataMetricProps = {
  label: string
  value: string
  className?: string
}

export function ErpDataMetric({ label, value, className }: ErpDataMetricProps) {
  return (
    <label className={cn("grid min-w-20 gap-0.5", className)}>
      <span className="px-1">{label}</span>
      <output className="flex h-4 items-center justify-end border border-input bg-background px-1 tabular-nums shadow-inner">
        {value}
      </output>
    </label>
  )
}
