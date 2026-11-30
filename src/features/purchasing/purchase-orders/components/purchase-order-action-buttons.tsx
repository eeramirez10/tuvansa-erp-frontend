import type { PurchaseOrderAction } from "@/features/purchasing/purchase-orders/model"
import { Button } from "@/shared/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card"

export function PurchaseOrderActionButtons({ actions, canCreate, onSelect }: {
  actions: readonly PurchaseOrderAction[]
  canCreate: boolean
  onSelect: (action: PurchaseOrderAction, shift: boolean) => void
}) {
  return (
    <Card size="sm">
      <CardHeader className="border-b bg-teal-700 py-1 text-white"><CardTitle>Acciones</CardTitle></CardHeader>
      <CardContent className="grid gap-0.5 py-1">
        {actions.map((action) => (
          <Button className="w-full justify-start" key={action.key} onClick={(event) => onSelect(action, event.shiftKey)} size="xs" variant="outline"
            disabled={!canCreate && (action.key === "duplicate" || action.key === "split")}
            title={action.key === "confirm-all" ? "Shift + clic para desconfirmar todo"
              : action.key === "duplicate" ? "Shift + clic para duplicar las partidas marcadas"
              : action.key === "labels" ? "Shift + clic para imprimir las partidas seleccionadas" : undefined}>
            {action.label}
          </Button>
        ))}
      </CardContent>
    </Card>
  )
}
