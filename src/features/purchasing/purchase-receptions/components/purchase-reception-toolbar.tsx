import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Delete01Icon from "@hugeicons/core-free-icons/Delete01Icon"
import Edit02Icon from "@hugeicons/core-free-icons/Edit02Icon"
import FileAddIcon from "@hugeicons/core-free-icons/FileAddIcon"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import { HugeiconsIcon } from "@hugeicons/react"
import { useReadOnlyCompany } from "@/features/startup/multicia/active-company"
import { ErpModuleToolbarPortal } from "@/features/workspace/components/erp-module-toolbar-portal"
import { Button } from "@/shared/ui/button"
import { Separator } from "@/shared/ui/separator"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip"

function Tool({ label, icon, onClick, disabled }: { label: string; icon: typeof ArrowLeft01Icon; onClick?: () => void; disabled?: boolean }) {
  return (
    <Tooltip><TooltipTrigger render={<Button aria-label={label} disabled={disabled} onClick={onClick} size="icon-lg" variant="outline" />}>
      <HugeiconsIcon className="size-5" icon={icon} strokeWidth={2} />
    </TooltipTrigger><TooltipContent>{label}</TooltipContent></Tooltip>
  )
}

export function PurchaseReceptionToolbar({ disabled, hasReception, canCreate, onCreate, onGeneralExpenses, onPrevious, onSearch, onNext, onCancel }: {
  disabled?: boolean
  hasReception: boolean
  canCreate: boolean
  onCreate: () => void
  onGeneralExpenses: () => void
  onPrevious: () => void
  onSearch: () => void
  onNext: () => void
  onCancel?: () => void
}) {
  const readOnly = useReadOnlyCompany()
  return (
    <ErpModuleToolbarPortal><div aria-label="Navegación de recepciones" className="flex items-center gap-1" role="toolbar">
      <Tool disabled={disabled || !hasReception} icon={ArrowLeft01Icon} label="Recepción anterior" onClick={onPrevious} />
      <Tool disabled={disabled} icon={Search01Icon} label="Buscar recepción" onClick={onSearch} />
      <Tool disabled={disabled || !hasReception} icon={ArrowRight01Icon} label="Recepción siguiente" onClick={onNext} />
      <Separator className="mx-0.5 h-5" orientation="vertical" />
      <Tool disabled={readOnly || !canCreate} icon={FileAddIcon} label="Nueva recepción" onClick={onCreate} />
      <Button disabled={readOnly} onClick={onGeneralExpenses} size="sm" type="button" variant="outline">Gastos múltiples</Button>
      <Tool disabled={readOnly || disabled || !onCancel} icon={Delete01Icon} label="Eliminar recepción" onClick={onCancel} />
      <Tool disabled icon={Edit02Icon} label="Editar recepción (sin edición general en German)" />
    </div></ErpModuleToolbarPortal>
  )
}
