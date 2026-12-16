import InformationCircleIcon from "@hugeicons/core-free-icons/InformationCircleIcon"
import { HugeiconsIcon } from "@hugeicons/react"
import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import {
  actionDialogTitles,
  actionDialogWidths,
  secondaryActionDialogTitles,
  secondaryActionDialogWidths,
} from "@/features/sales/orders/components/order-action-dialog-metadata"
import { OrderActionDesignContent } from "@/features/sales/orders/components/order-action-design-content"
import { OrderPrintDialog } from "@/features/sales/orders/components/order-print-dialog"
import { OrderCommentsContent } from "@/features/sales/orders/components/order-comments-content"
import { OrderSecondaryActionDesignContent } from "@/features/sales/orders/components/order-secondary-action-design-content"
import { orderKeys, orderPanelQueryOptions } from "@/features/sales/orders/logic"
import type { Order, OrderPanelDefinition } from "@/features/sales/orders/model"
import { updateOrderComments } from "@/features/sales/orders/services/order-service"
import { useReadOnlyCompany } from "@/features/startup/multicia/active-company"
import { getApiErrorMessage } from "@/shared/api/api-error"
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import {
  ErpDataDialog,
  ErpDataDialogBody,
} from "@/shared/ui/erp-data-dialog"
import { Spinner } from "@/shared/ui/spinner"

type PanelDialogProps = {
  order: Order
  panel: OrderPanelDefinition
  onOpenChange: (open: boolean) => void
}

function QueryState({
  isPending,
  isError,
  available,
  reason,
}: {
  isPending: boolean
  isError: boolean
  available?: boolean
  reason?: string
}) {
  if (isPending) {
    return <div className="grid min-h-64 place-items-center"><Spinner /></div>
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <HugeiconsIcon icon={InformationCircleIcon} />
        <AlertTitle>No fue posible cargar la acción</AlertTitle>
        <AlertDescription>Revise la conexión con la API.</AlertDescription>
      </Alert>
    )
  }

  if (available === false) {
    return (
      <Alert>
        <HugeiconsIcon icon={InformationCircleIcon} />
        <AlertTitle>Acción no disponible</AlertTitle>
        <AlertDescription>{reason}</AlertDescription>
      </Alert>
    )
  }

  return null
}

function CommentsPanelDialog({ order, panel, onOpenChange }: PanelDialogProps) {
  const readOnly = useReadOnlyCompany()
  const queryClient = useQueryClient()
  const query = useQuery(orderPanelQueryOptions(order.id, panel.key))
  const data = query.data?.data
  const hasStatus = query.isPending || query.isError || data?.available === false
  const [exchangeRate, setExchangeRate] = useState(order.exchangeRate > 0 ? order.exchangeRate : 1)
  const [collectionCurrency, setCollectionCurrency] = useState<"DOLARES" | "PESOS">(
    order.captureDetails?.collectionCurrency ?? (order.currencyId === 1 ? "DOLARES" : "PESOS"),
  )
  const mutation = useMutation({
    mutationFn: () => updateOrderComments(order.id, { exchangeRate, collectionCurrency }),
    onSuccess: async updated => {
      queryClient.setQueryData(orderKeys.detail(updated.id), updated)
      await queryClient.invalidateQueries({ queryKey: orderKeys.all })
      onOpenChange(false)
    },
  })

  return (
    <ErpDataDialog
      className="sm:max-w-[62rem]"
      description={`Comentarios del pedido ${order.number}`}
      onOpenChange={onOpenChange}
      title="Comentarios del pedido"
      tone="sales"
    >
      <ErpDataDialogBody className="grid gap-1.5">
        <QueryState
          available={data?.available}
          isError={query.isError}
          isPending={query.isPending}
          reason={data?.reason}
        />
        {!hasStatus && data && <OrderCommentsContent collectionCurrency={collectionCurrency} exchangeRate={exchangeRate} onCollectionCurrencyChange={setCollectionCurrency} onExchangeRateChange={setExchangeRate} order={order} panel={data} readOnly={readOnly} />}
        {mutation.isError && <Alert variant="destructive"><AlertTitle>No fue posible guardar los comentarios</AlertTitle><AlertDescription>{getApiErrorMessage(mutation.error)}</AlertDescription></Alert>}
        <footer className="flex justify-end gap-1">
          {!readOnly && <Button disabled={hasStatus || mutation.isPending || !Number.isFinite(exchangeRate) || exchangeRate <= 0} onClick={() => mutation.mutate()} size="sm">{mutation.isPending && <Spinner />}OK</Button>}
          <Button disabled={mutation.isPending} onClick={() => onOpenChange(false)} size="sm" variant="outline">{readOnly ? "Cerrar" : "Cancelar"}</Button>
        </footer>
      </ErpDataDialogBody>
    </ErpDataDialog>
  )
}

function ActionDesignDialog({ order, panel, onOpenChange }: PanelDialogProps) {
  return (
    <ErpDataDialog
      className={actionDialogWidths[panel.key] ?? "sm:max-w-[48rem]"}
      description={`Diseño de ${panel.label} para el pedido ${order.number}`}
      onOpenChange={onOpenChange}
      title={actionDialogTitles[panel.key] ?? panel.label}
      tone="sales"
    >
      <ErpDataDialogBody>
        <OrderActionDesignContent
          onClose={() => onOpenChange(false)}
          order={order}
          panel={panel}
        />
      </ErpDataDialogBody>
    </ErpDataDialog>
  )
}

function SecondaryActionDesignDialog({ order, panel, onOpenChange }: PanelDialogProps) {
  return (
    <ErpDataDialog
      className={secondaryActionDialogWidths[panel.key] ?? "sm:max-w-[48rem]"}
      description={`Diseño de ${panel.label} para el pedido ${order.number}`}
      onOpenChange={onOpenChange}
      title={secondaryActionDialogTitles[panel.key] ?? panel.label}
      tone="sales"
    >
      <ErpDataDialogBody>
        <OrderSecondaryActionDesignContent
          onClose={() => onOpenChange(false)}
          order={order}
          panel={panel}
        />
      </ErpDataDialogBody>
    </ErpDataDialog>
  )
}

export function OrderPanelDialog(props: PanelDialogProps) {
  if (props.panel.key === "print") return <OrderPrintDialog id={props.order.id} number={props.order.number} onClose={() => props.onOpenChange(false)} />
  if (props.panel.key === "comments") return <CommentsPanelDialog {...props} />
  if (props.panel.section === "actions") return <ActionDesignDialog {...props} />
  return <SecondaryActionDesignDialog {...props} />
}
