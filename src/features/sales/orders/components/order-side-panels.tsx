import type { OrderPanelDefinition } from "@/features/sales/orders/model"
import { useReadOnlyCompany } from "@/features/startup/multicia/active-company"
import { Button } from "@/shared/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card"

const writeActions = new Set<OrderPanelDefinition["key"]>([
  "assign-all", "authorize", "quote-conversion", "duplicate", "transfer", "assign-ct",
  "consolidate", "split-ct", "purchase-order", "split",
])

export function OrderPanelButtons({
  title, panels, onSelect, authorization,
}: {
  title: string
  panels: readonly OrderPanelDefinition[]
  onSelect: (panel: OrderPanelDefinition) => void
  authorization?: { pressed: boolean; pending: boolean }
}) {
  const readOnly = useReadOnlyCompany()
  return (
    <Card size="sm">
      <CardHeader className="border-b bg-module-sales/15 py-1"><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent className="grid gap-0.5 py-1">
        {panels.map((panel) => {
          const toggle = panel.key === "authorize" ? authorization : undefined
          return (
            <Button
              aria-keyshortcuts={toggle && "Control+A"}
              aria-pressed={toggle?.pressed}
              className="w-full justify-start"
              disabled={toggle?.pending || (readOnly && writeActions.has(panel.key))}
              key={panel.key}
              onClick={() => onSelect(panel)}
              size="xs"
              variant="outline"
            >
              {panel.label}
            </Button>
          )
        })}
      </CardContent>
    </Card>
  )
}
