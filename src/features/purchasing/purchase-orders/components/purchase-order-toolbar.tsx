import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Delete01Icon from "@hugeicons/core-free-icons/Delete01Icon"
import Edit02Icon from "@hugeicons/core-free-icons/Edit02Icon"
import FileAddIcon from "@hugeicons/core-free-icons/FileAddIcon"
import PackageIcon from "@hugeicons/core-free-icons/PackageIcon"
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

export function PurchaseOrderToolbar({ disabled, hasOrder, canCreate, canReceive, onPrevious, onSearch, onNext, onCreate, onEdit, onRemove, onReceive }: {
  disabled?: boolean
  hasOrder: boolean
  canCreate: boolean
  canReceive: boolean
  onPrevious: () => void
  onSearch: () => void
  onNext: () => void
  onCreate: () => void
  onEdit: () => void
  onRemove: () => void
  onReceive?: () => void
}) {
  const readOnly = useReadOnlyCompany()
  return (
    <ErpModuleToolbarPortal><div aria-label="Navegación de órdenes de compra" className="flex items-center gap-1" role="toolbar">
      <Tool disabled={disabled || !hasOrder} icon={ArrowLeft01Icon} label="Orden anterior" onClick={onPrevious} />
      <Tool disabled={disabled} icon={Search01Icon} label="Buscar orden" onClick={onSearch} />
      <Tool disabled={disabled || !hasOrder} icon={ArrowRight01Icon} label="Orden siguiente" onClick={onNext} />
      <Separator className="mx-0.5 h-5" orientation="vertical" />
      <Tool disabled={readOnly || disabled || !canCreate} icon={FileAddIcon} label="Nueva orden" onClick={onCreate} />
      <Tool disabled={readOnly || disabled || !hasOrder} icon={Delete01Icon} label="Baja de orden de compra" onClick={onRemove} />
      <Tool disabled={readOnly || disabled || !hasOrder} icon={Edit02Icon} label="Editar orden" onClick={onEdit} />
      {onReceive && <Tool disabled={readOnly || disabled || !canReceive} icon={PackageIcon} label="Nueva recepción" onClick={onReceive} />}
    </div></ErpModuleToolbarPortal>
  )
}
