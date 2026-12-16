import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useNavigate, useParams } from "react-router"
import { queryClient as sessionClient } from "@/app/providers/query-client"
import { paths } from "@/app/router/paths"
import { PostingReversalDialog } from "@/features/accounts-payable/components/posting-reversal-dialog"
import { webSessionOptions } from "@/features/general-data/users/logic"
import { GeneralExpensesDialog } from "@/features/purchasing/purchase-receptions/components/general-expenses-dialog"
import { PurchaseReceptionActionButtons } from "@/features/purchasing/purchase-receptions/components/purchase-reception-action-buttons"
import { PurchaseReceptionActionDialog } from "@/features/purchasing/purchase-receptions/components/purchase-reception-action-dialog"
import { PurchaseReceptionCreateDialog } from "@/features/purchasing/purchase-receptions/components/purchase-reception-create-dialog"
import { PurchaseReceptionDetails } from "@/features/purchasing/purchase-receptions/components/purchase-reception-details"
import { PurchaseReceptionPieceLineDialog } from "@/features/purchasing/purchase-receptions/components/purchase-reception-piece-line-dialog"
import { PurchaseReceptionSearchDialog } from "@/features/purchasing/purchase-receptions/components/purchase-reception-search-dialog"
import { PurchaseReceptionToolbar } from "@/features/purchasing/purchase-receptions/components/purchase-reception-toolbar"
import { purchaseReceptionActions } from "@/features/purchasing/purchase-receptions/constants"
import { purchaseReceptionKeys, purchaseReceptionQueryOptions } from "@/features/purchasing/purchase-receptions/logic"
import type { PurchaseReception, PurchaseReceptionAction, PurchaseReceptionCancellationKind, PurchaseReceptionLine } from "@/features/purchasing/purchase-receptions/model"
import {
  cancelPurchaseReception,
  getAdjacentPurchaseReception,
  getPurchaseReceptionCancellationPreview,
} from "@/features/purchasing/purchase-receptions/services/purchase-reception-service"
import { companySessionKey } from "@/features/startup/multicia/logic"
import { useReadOnlyCompany } from "@/features/startup/multicia/active-company"
import { getApiErrorMessage } from "@/shared/api/api-error"
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert"
import { DesktopWindowIdentity, useDesktopWindowCollection } from "@/shared/ui/desktop-window-context"

type Notice = { title: string; message: string; error?: boolean }
type PurchaseReceptionActionWindow = {
  reception: PurchaseReception
  action: PurchaseReceptionAction
  line?: PurchaseReceptionLine
  labelLineIds?: readonly number[]
}
type CancellationWindow = { id: number; kind: PurchaseReceptionCancellationKind }
const isLocalOrderReception = (id: number) => id >= 6_700_000_000_000 && id < 6_700_100_000_000

function cancellationKind(reception: PurchaseReception): PurchaseReceptionCancellationKind | null {
  if (reception.number.startsWith("GAW") && reception.totals.expenseTaxes) return "expense"
  if (reception.number.startsWith("RA") && reception.cancellationAvailable === true) return "reception"
  return (reception.companyId ?? 1) === 1 && isLocalOrderReception(reception.id)
    ? "reception"
    : null
}

export function PurchaseReceptionCatalogPage() {
  const readOnly = useReadOnlyCompany()
  const id = Number(useParams().purchaseReceptionId)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: reception } = useQuery({ ...purchaseReceptionQueryOptions(id), enabled: id > 0 })
  const { data: session } = useQuery(webSessionOptions, sessionClient)
  const companyId = Number(sessionStorage.getItem(companySessionKey) ?? "1")
  const canCreate = companyId !== 1 || session?.capabilities.captureMexicoPurchaseReceptions === true
  const [searchOpen, setSearchOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [generalExpensesOpen, setGeneralExpensesOpen] = useState(false)
  const [lineSelection, setLineSelection] = useState<{ receiptId: number; lineId: number } | null>(null)
  const { windows: actionWindows, openWindow: openActionWindow, closeWindow: closeActionWindow } = useDesktopWindowCollection<PurchaseReceptionActionWindow>()
  const { windows: cancellationWindows, openWindow: openCancellation, closeWindow: closeCancellation } = useDesktopWindowCollection<CancellationWindow>()
  const [notice, setNotice] = useState<Notice | null>(null)
  const kind = reception ? cancellationKind(reception) : null
  const showCancellation = !readOnly && reception && kind
    ? () => openCancellation(`purchase-receptions:${reception.id}:cancel-${kind}`, { id: reception.id, kind })
    : undefined
  const selectLine = reception && !reception.cancelled && reception.lines.length > 0 &&
    (isLocalOrderReception(reception.id) || /^R[AW]\d/.test(reception.number))
  const selectedLine = selectLine && lineSelection?.receiptId === reception.id
    ? reception.lines.find((line) => line.id === lineSelection.lineId)
    : undefined

  const openAction = (document: PurchaseReception, action: PurchaseReceptionAction, selectedOnly: boolean) => {
    const needsLine = action.key === "add-pieces" || action.key === "edit-pieces"
    if (needsLine && !selectedLine) return
    const line = needsLine ? selectedLine : undefined
    const labelLineIds = selectedOnly ? selectedLine ? [selectedLine.id] : [] : undefined
    const lineKey = line ? `:${line.id}` : selectedOnly ? `:selected:${selectedLine?.id ?? ""}` : ""
    openActionWindow(`purchase-receptions:${document.id}:${action.key}${lineKey}`, { reception: document, action, line, labelLineIds })
  }

  const openReception = (next: PurchaseReception) => {
    queryClient.setQueryData(purchaseReceptionKeys.detail(next.id), next)
    void navigate(paths.purchaseReception(next.id))
  }

  const navigation = useMutation({
    mutationFn: (direction: "previous" | "next") => getAdjacentPurchaseReception(id, direction),
    onSuccess: (next, direction) => next
      ? openReception(next)
      : setNotice({ title: "Fin del catálogo", message: direction === "previous" ? "Esta es la primera recepción disponible." : "Esta es la última recepción disponible." }),
    onError: (error) => setNotice({ title: "No fue posible navegar", message: getApiErrorMessage(error), error: true }),
  })

  return (
    <section className="grid w-full min-w-0 items-start gap-2 p-2 @min-[44rem]/erp:grid-cols-[9rem_minmax(0,1fr)]">
      <PurchaseReceptionToolbar
        canCreate={canCreate}
        disabled={navigation.isPending}
        hasReception={Boolean(reception)}
        onCancel={kind === "reception" && !reception?.cancelled ? showCancellation : undefined}
        onCreate={() => setCreateOpen(true)}
        onGeneralExpenses={() => setGeneralExpensesOpen(true)}
        onNext={() => navigation.mutate("next")}
        onPrevious={() => navigation.mutate("previous")}
        onSearch={() => setSearchOpen(true)}
      />
      <aside>{reception && <PurchaseReceptionActionButtons actions={purchaseReceptionActions}
        canSelectLine={Boolean(selectLine)} hasSelectedLine={Boolean(selectedLine)}
        onSelect={(action, selectedOnly) => openAction(reception, action, selectedOnly)} />}</aside>
      <section className="min-w-0">
        {notice && <Alert className="mb-2" variant={notice.error ? "destructive" : "default"}><AlertTitle>{notice.title}</AlertTitle><AlertDescription>{notice.message}</AlertDescription></Alert>}
        {reception && <PurchaseReceptionDetails
          onCancel={showCancellation}
          onSelectLine={selectLine ? (lineId) => setLineSelection({ receiptId: reception.id, lineId }) : undefined}
          reception={reception}
          selectedLineId={selectedLine?.id}
        />}
      </section>

      {searchOpen && (
        <DesktopWindowIdentity id="purchase-receptions:search"><PurchaseReceptionSearchDialog
          onOpenChange={setSearchOpen}
          onSelect={(selected) => { setSearchOpen(false); void navigate(paths.purchaseReception(selected.id)) }}
        /></DesktopWindowIdentity>
      )}
      {createOpen && (
        <DesktopWindowIdentity id="purchase-receptions:create">
          <PurchaseReceptionCreateDialog
            onClose={() => setCreateOpen(false)}
            onCreated={(next) => { setCreateOpen(false); setNotice(null); openReception(next) }}
          />
        </DesktopWindowIdentity>
      )}
      {generalExpensesOpen && <DesktopWindowIdentity id="purchase-receptions:general-expenses">
        <GeneralExpensesDialog onClose={() => setGeneralExpensesOpen(false)} />
      </DesktopWindowIdentity>}
      {cancellationWindows.map(({ id: windowId, payload: { id: receptionId, kind } }) => (
        <DesktopWindowIdentity id={windowId} key={windowId}>
          <PostingReversalDialog
            kind={kind}
            load={signal => getPurchaseReceptionCancellationPreview(receptionId, kind, signal)}
            onClose={() => closeCancellation(windowId)}
            queryKey={purchaseReceptionKeys.cancellation(receptionId, kind)}
            record={input => cancelPurchaseReception(receptionId, kind, input)}
          />
        </DesktopWindowIdentity>
      ))}
      {actionWindows.map(({ id: windowId, payload: { action, line, labelLineIds, reception: document } }) => (
        <DesktopWindowIdentity id={windowId} key={windowId}>
          {line && (action.key === "add-pieces" || action.key === "edit-pieces")
            ? <PurchaseReceptionPieceLineDialog line={line} mode={action.key === "add-pieces" ? "add" : "edit"}
                onClose={() => closeActionWindow(windowId)} reception={document} />
            : <PurchaseReceptionActionDialog action={action} labelLineIds={labelLineIds}
                onClose={() => closeActionWindow(windowId)} reception={document} />}
        </DesktopWindowIdentity>
      ))}
    </section>
  )
}
