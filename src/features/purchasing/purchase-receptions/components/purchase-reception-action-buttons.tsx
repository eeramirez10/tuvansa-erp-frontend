import type { PurchaseReceptionAction } from "@/features/purchasing/purchase-receptions/model"
import { useReadOnlyCompany } from "@/features/startup/multicia/active-company"
import { Button } from "@/shared/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card"

const writeActions = new Set<PurchaseReceptionAction["key"]>([
  "add-pieces", "add-loose-pieces", "change-supplier", "document", "ticket-to-invoice", "transfer", "edit-pieces",
])

export function PurchaseReceptionActionButtons({ actions, onSelect, canSelectLine, hasSelectedLine }: {
  actions: readonly PurchaseReceptionAction[]
  onSelect: (action: PurchaseReceptionAction, selectedOnly: boolean) => void
  canSelectLine: boolean
  hasSelectedLine: boolean
}) {
  const readOnly = useReadOnlyCompany()
  return (
    <Card size="sm">
      <CardHeader className="border-b bg-teal-700 py-1 text-white"><CardTitle>Acciones</CardTitle></CardHeader>
      <CardContent className="grid gap-0.5 py-1">
        {actions.map((action, index) => {
          const needsLine = action.key === "add-pieces" || action.key === "edit-pieces"
          const reason = readOnly && writeActions.has(action.key) ? "Sucursal de solo lectura."
            : action.key === "add-loose-pieces" ? "El complemento de piezas sueltas está desactivado."
            : needsLine && !canSelectLine ? "Disponible en recepciones vigentes con partidas."
            : needsLine && !hasSelectedLine ? "Selecciona una partida de la recepción."
            : undefined
          return (
            <Button
              aria-description={reason}
              className={`${index === 12 || index === 14 ? "mt-2" : ""} w-full justify-start`}
              disabled={Boolean(reason)}
              key={action.key}
              onClick={(event) => onSelect(action, action.key === "labels" && event.shiftKey)}
              size="xs"
              title={reason ?? (action.key === "labels" ? "Mayús para imprimir solo la partida seleccionada" : undefined)}
              variant="outline"
            >
              {action.label}
            </Button>
          )
        })}
      </CardContent>
    </Card>
  )
}
