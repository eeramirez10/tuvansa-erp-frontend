import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useNavigate, useParams } from "react-router"
import { queryClient as sessionClient } from "@/app/providers/query-client"
import { paths } from "@/app/router/paths"
import { webSessionOptions } from "@/features/general-data/users/logic"
import { PurchaseOrderActionButtons } from "@/features/purchasing/purchase-orders/components/purchase-order-action-buttons"
import { PurchaseOrderActionDialog } from "@/features/purchasing/purchase-orders/components/purchase-order-action-dialog"
import { PurchaseOrderCreateDialog } from "@/features/purchasing/purchase-orders/components/purchase-order-create-dialog"
import { PurchaseOrderDetails } from "@/features/purchasing/purchase-orders/components/purchase-order-details"
import { PurchaseOrderEditDialog } from "@/features/purchasing/purchase-orders/components/purchase-order-edit-dialog"
import { PurchaseOrderRemovalDialog } from "@/features/purchasing/purchase-orders/components/purchase-order-removal-dialog"
import { PurchaseOrderSearchDialog } from "@/features/purchasing/purchase-orders/components/purchase-order-search-dialog"
import { PurchaseOrderToolbar } from "@/features/purchasing/purchase-orders/components/purchase-order-toolbar"
import { purchaseOrderActions } from "@/features/purchasing/purchase-orders/constants"
import { purchaseOrderKeys, purchaseOrderQueryOptions } from "@/features/purchasing/purchase-orders/logic"
import type { PurchaseOrder, PurchaseOrderAction, PurchaseOrderConfirmationMode, PurchaseOrderRemovalResult } from "@/features/purchasing/purchase-orders/model"
import { getAdjacentPurchaseOrder } from "@/features/purchasing/purchase-orders/services/purchase-order-service"
import { PurchaseReceptionCreateDialog } from "@/features/purchasing/purchase-receptions/components/purchase-reception-create-dialog"
import { companySessionKey } from "@/features/startup/multicia/logic"
import { getApiErrorMessage } from "@/shared/api/api-error"
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert"
import { DesktopWindowIdentity, useDesktopWindowCollection } from "@/shared/ui/desktop-window-context"

type Notice = { title: string; message: string; error?: boolean }
type PurchaseOrderActionWindow = {
  purchaseOrder: PurchaseOrder
  action: PurchaseOrderAction
  confirmation?: PurchaseOrderConfirmationMode
  markedOnly?: boolean
  labelLineIds?: readonly number[]
}

export function PurchaseOrderCatalogPage() {
  const id = Number(useParams().purchaseOrderId)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: purchaseOrder } = useQuery({ ...purchaseOrderQueryOptions(id), enabled: id > 0 })
  const { data: session } = useQuery(webSessionOptions, sessionClient)
  const companyId = Number(sessionStorage.getItem(companySessionKey) ?? "1")
  const canCreate = companyId !== 1 || session?.capabilities.captureMexicoPurchaseOrders === true
  const canReceive = (purchaseOrder?.companyId ?? 1) !== 1 || session?.capabilities.captureMexicoPurchaseReceptions === true
  const [searchOpen, setSearchOpen] = useState(false)
  const [receiptOrderNumber, setReceiptOrderNumber] = useState<string | null>(null)
  const { windows: createWindows, openWindow: openCreateWindow, closeWindow: closeCreateWindow } = useDesktopWindowCollection<null>()
  const { windows: actionWindows, openWindow: openActionWindow, closeWindow: closeActionWindow } = useDesktopWindowCollection<PurchaseOrderActionWindow>()
  const { windows: editWindows, openWindow: openEditWindow, closeWindow: closeEditWindow } = useDesktopWindowCollection<number>()
  const { windows: removalWindows, openWindow: openRemovalWindow, closeWindow: closeRemovalWindow } = useDesktopWindowCollection<number>()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [lineSelection, setLineSelection] = useState<{ orderId: number; lineIds: number[] }>()
  const selectedLineIds = lineSelection?.orderId === id ? lineSelection.lineIds : []

  const openPurchaseOrder = (next: PurchaseOrder) => {
    queryClient.setQueryData(purchaseOrderKeys.detail(next.id), next)
    void navigate(paths.purchaseOrder(next.id))
  }

  const navigation = useMutation({
    mutationFn: (direction: "previous" | "next") => getAdjacentPurchaseOrder(id, direction),
    onSuccess: (next, direction) => next
      ? openPurchaseOrder(next)
      : setNotice({ title: "Fin del catálogo", message: direction === "previous" ? "Esta es la primera orden disponible." : "Esta es la última orden disponible." }),
    onError: (error) => setNotice({ title: "No fue posible navegar", message: getApiErrorMessage(error), error: true }),
  })

  function onRemoved(result: PurchaseOrderRemovalResult, windowId: string) {
    closeRemovalWindow(windowId)
    for (const window of editWindows) if (window.payload === result.id) closeEditWindow(window.id)
    for (const window of actionWindows) if (window.payload.purchaseOrder.id === result.id) closeActionWindow(window.id)
    const detail = purchaseOrderKeys.detail(result.id)
    void queryClient.cancelQueries({ queryKey: detail })
    void queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.searches() })
    void queryClient.invalidateQueries({ queryKey: ["inventories", "products"] })
    if (id === result.id) {
      const next = result.replacement
      if (next) queryClient.setQueryData(purchaseOrderKeys.detail(next.id), next)
      void (async () => {
        if (!next) await queryClient.refetchQueries({ queryKey: purchaseOrderKeys.search({ page: 1, pageSize: 1 }), exact: true })
        await navigate(next ? paths.purchaseOrder(next.id) : paths.purchaseOrders, { replace: true })
        queryClient.removeQueries({ queryKey: detail })
      })()
    } else queryClient.removeQueries({ queryKey: detail })
    setNotice({ title: "Orden dada de baja", message: `La orden ${result.number} se retiró del catálogo.` })
  }

  return (
    <section className="grid w-full min-w-0 items-start gap-2 p-2 @min-[44rem]/erp:grid-cols-[9rem_minmax(0,1fr)]">
      <PurchaseOrderToolbar
        canCreate={canCreate}
        canReceive={canReceive}
        disabled={navigation.isPending}
        hasOrder={!!purchaseOrder}
        onCreate={() => openCreateWindow("purchase-orders:create", null)}
        onEdit={() => { if (purchaseOrder) openEditWindow(`purchase-orders:${purchaseOrder.id}:edit`, purchaseOrder.id) }}
        onRemove={() => { if (purchaseOrder) openRemovalWindow(`purchase-orders:${purchaseOrder.id}:removal`, purchaseOrder.id) }}
        onReceive={purchaseOrder?.documentKind === "order" ? () => setReceiptOrderNumber(purchaseOrder.number) : undefined}
        onNext={() => navigation.mutate("next")}
        onPrevious={() => navigation.mutate("previous")}
        onSearch={() => setSearchOpen(true)}
      />
      <aside>{purchaseOrder && <PurchaseOrderActionButtons actions={purchaseOrderActions}
        canCreate={(purchaseOrder.companyId ?? 1) !== 1 || session?.capabilities.captureMexicoPurchaseOrders === true}
        onSelect={(action, shift) => {
        const confirmation = action.key === "confirm-all" && shift ? "unconfirm" : undefined
        const markedOnly = action.key === "duplicate" && shift
        const selectedLabels = action.key === "labels" && shift
        const windowId = `purchase-orders:${purchaseOrder.id}:${action.key}${confirmation ? ":unconfirm" : markedOnly ? ":marked" : selectedLabels ? ":selected" : ""}`
        openActionWindow(windowId, { purchaseOrder, action, confirmation, markedOnly,
          ...(selectedLabels ? { labelLineIds: selectedLineIds } : {}) })
      }} />}</aside>
      <section className="min-w-0">
        {notice && <Alert className="mb-2" variant={notice.error ? "destructive" : "default"}><AlertTitle>{notice.title}</AlertTitle><AlertDescription>{notice.message}</AlertDescription></Alert>}
        {purchaseOrder && <PurchaseOrderDetails purchaseOrder={purchaseOrder} selectedLineIds={selectedLineIds}
          onToggleLine={(lineId) => setLineSelection({
            orderId: id,
            lineIds: selectedLineIds.includes(lineId) ? selectedLineIds.filter((current) => current !== lineId) : [...selectedLineIds, lineId],
          })} />}
      </section>

      {searchOpen && (
        <DesktopWindowIdentity id="purchase-orders:search"><PurchaseOrderSearchDialog
          onOpenChange={setSearchOpen}
          onSelect={(selected) => { setSearchOpen(false); void navigate(paths.purchaseOrder(selected.id)) }}
        /></DesktopWindowIdentity>
      )}
      {createWindows.map(({ id: windowId }) => <DesktopWindowIdentity id={windowId} key={windowId}><PurchaseOrderCreateDialog
        onClose={() => closeCreateWindow(windowId)}
        onCreated={(order) => { closeCreateWindow(windowId); setNotice(null); openPurchaseOrder(order) }}
      /></DesktopWindowIdentity>)}
      {receiptOrderNumber && (
        <DesktopWindowIdentity id={`purchase-orders:reception:${receiptOrderNumber}`} key={receiptOrderNumber}>
          <PurchaseReceptionCreateDialog initialOrderNumber={receiptOrderNumber}
            onClose={() => setReceiptOrderNumber(null)}
            onCreated={(reception) => { setReceiptOrderNumber(null); void navigate(paths.purchaseReception(reception.id)) }} />
        </DesktopWindowIdentity>
      )}
      {actionWindows.map((window) => <DesktopWindowIdentity id={window.id} key={window.id}><PurchaseOrderActionDialog action={window.payload.action}
        confirmation={window.payload.confirmation} onClose={() => closeActionWindow(window.id)} purchaseOrder={window.payload.purchaseOrder}
        markedOnly={window.payload.markedOnly}
        labelLineIds={window.payload.labelLineIds}
        onOrderCreated={(order) => { closeActionWindow(window.id); setNotice(null); openPurchaseOrder(order) }}
      /></DesktopWindowIdentity>)}
      {editWindows.map((window) => <DesktopWindowIdentity id={window.id} key={window.id}><PurchaseOrderEditDialog id={window.payload} onClose={() => closeEditWindow(window.id)} /></DesktopWindowIdentity>)}
      {removalWindows.map((window) => <DesktopWindowIdentity id={window.id} key={window.id}><PurchaseOrderRemovalDialog
        id={window.payload} onClose={() => closeRemovalWindow(window.id)} onRemoved={(result) => onRemoved(result, window.id)}
      /></DesktopWindowIdentity>)}
    </section>
  )
}
