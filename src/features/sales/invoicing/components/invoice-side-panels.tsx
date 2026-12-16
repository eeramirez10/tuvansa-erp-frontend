import type { InvoicePanelDefinition } from "@/features/sales/invoicing/model"
import { useReadOnlyCompany } from "@/features/startup/multicia/active-company"
import { Button } from "@/shared/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card"

const writeActions = new Set<InvoicePanelDefinition["key"]>([
  "seal", "ticket-to-invoice", "transfer", "edit-pieces", "truck-settlement",
])

export function InvoicePanelButtons({
  title,
  panels,
  onSelect,
}: {
  title: string
  panels: readonly InvoicePanelDefinition[]
  onSelect: (panel: InvoicePanelDefinition) => void
}) {
  const readOnly = useReadOnlyCompany()
  return (
    <Card size="sm">
      <CardHeader className="border-b bg-module-sales/15 py-1">
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-0.5 py-1">
        {panels.map((panel) => (
          <Button
            className="w-full justify-start"
            disabled={readOnly && writeActions.has(panel.key)}
            key={panel.key}
            onClick={() => onSelect(panel)}
            size="xs"
            variant="outline"
          >
            {panel.label}
          </Button>
        ))}
      </CardContent>
    </Card>
  )
}
