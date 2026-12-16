import type { AccountingPolicyAction } from "@/features/accounting/policies/model"
import { useReadOnlyCompany } from "@/features/startup/multicia/active-company"
import { Button } from "@/shared/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card"

const writeActions = new Set<AccountingPolicyAction["key"]>(["duplicate", "duplicate-liability", "apply", "unapply"])

export function AccountingPolicyActionButtons({ actions, disabled, onSelect }: {
  actions: readonly AccountingPolicyAction[]
  disabled?: boolean
  onSelect: (action: AccountingPolicyAction) => void
}) {
  const readOnly = useReadOnlyCompany()
  return (
    <Card size="sm">
      <CardHeader className="border-b bg-teal-700 py-1 text-white"><CardTitle>Acciones</CardTitle></CardHeader>
      <CardContent className="grid gap-0.5 py-1">
        {actions.map((action) => (
          <Button className="w-full justify-start" disabled={disabled || (readOnly && writeActions.has(action.key))} key={action.key} onClick={() => onSelect(action)} size="xs" variant="outline">
            {action.label}
          </Button>
        ))}
      </CardContent>
    </Card>
  )
}
