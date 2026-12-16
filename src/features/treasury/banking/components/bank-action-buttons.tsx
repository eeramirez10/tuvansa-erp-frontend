import { availableBankPanels, bankActionLabels } from "@/features/treasury/banking/constants"
import type { BankPanelDefinition } from "@/features/treasury/banking/model"
import { useReadOnlyCompany } from "@/features/startup/multicia/active-company"
import { Button } from "@/shared/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card"

const writePanels = new Set<BankPanelDefinition["key"]>(["automatic-reconciliation", "transfer"])

export function BankActionButtons({ onSelect }: { onSelect: (panel: BankPanelDefinition) => void }) {
  const readOnly = useReadOnlyCompany()
  return <Card className="h-full" size="sm"><CardHeader className="border-b bg-module-banking/15 py-1"><CardTitle>Acciones</CardTitle></CardHeader><CardContent className="grid gap-0.5 py-1">
    {bankActionLabels.map((label) => {
      const panel = availableBankPanels.find((item) => item.label === label)
      return <Button className="h-auto min-h-5 w-full justify-start whitespace-normal text-left" disabled={!panel || (readOnly && writePanels.has(panel.key))} key={label} onClick={() => panel && onSelect(panel)} size="xs" type="button" variant="outline">{label}</Button>
    })}
  </CardContent></Card>
}
