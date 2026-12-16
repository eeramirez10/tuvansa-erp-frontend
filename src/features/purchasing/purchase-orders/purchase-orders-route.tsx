import type { LoaderFunctionArgs } from "react-router"
import { redirect } from "react-router"
import { getCompanyQueryClient } from "@/app/providers/query-client"
import { paths } from "@/app/router/paths"
import {
  purchaseOrderQueryOptions,
  purchaseOrderSearchQueryOptions,
} from "@/features/purchasing/purchase-orders/logic"
import { PurchaseOrderCatalogPage } from "@/features/purchasing/purchase-orders/pages/purchase-order-catalog-page"

export async function loader({ params }: LoaderFunctionArgs) {
  if (params.purchaseOrderId === undefined) {
    const result = await getCompanyQueryClient().ensureQueryData(purchaseOrderSearchQueryOptions({ page: 1, pageSize: 1 }))
    const purchaseOrder = result.data[0]
    if (!purchaseOrder) return null
    return redirect(paths.purchaseOrder(purchaseOrder.id))
  }
  const id = Number(params.purchaseOrderId)
  if (!Number.isInteger(id) || id <= 0) throw new Response("Identificador de orden inválido", { status: 400 })
  await getCompanyQueryClient().ensureQueryData(purchaseOrderQueryOptions(id))
  return null
}

export function Component() {
  return <PurchaseOrderCatalogPage />
}
