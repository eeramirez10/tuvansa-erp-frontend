import type { LoaderFunctionArgs } from "react-router"
import { redirect, useParams } from "react-router"
import { getCompanyQueryClient, queryClient } from "@/app/providers/query-client"
import { paths } from "@/app/router/paths"
import { webSessionKey } from "@/features/general-data/users/logic"
import type { WebSession } from "@/features/general-data/users/model"
import { orderByNumberQueryOptions, orderKeys, orderQueryOptions } from "@/features/sales/orders/logic"
import { OrderCatalogPage } from "@/features/sales/orders/pages/order-catalog-page"
import { searchOrders } from "@/features/sales/orders/services/order-service"
import { isApiNotFound } from "@/shared/api/api-error"
import { readTabCompanyId } from "@/shared/api/company-storage"
import { Alert, AlertDescription } from "@/shared/ui/alert"

export async function loader({ params }: LoaderFunctionArgs) {
  const companyClient = getCompanyQueryClient()
  if (params.orderId === undefined) {
    if ((readTabCompanyId() ?? 1) === 1 && !queryClient.getQueryData<WebSession | null>(webSessionKey)?.user.access?.ownCustomersOnly) {
      const order = await companyClient.ensureQueryData(orderByNumberQueryOptions("P010773")).catch(error => {
        if (isApiNotFound(error)) return null
        throw error
      })
      if (order) {
        companyClient.setQueryData(orderKeys.detail(order.id), order)
        return redirect(paths.salesOrder(order.id))
      }
    }
    const result = await searchOrders({ page: 1, pageSize: 1 })
    const first = result.data[0]
    return first ? redirect(paths.salesOrder(first.id)) : null
  }
  const orderId = Number(params.orderId)
  if (!Number.isInteger(orderId) || orderId <= 0) throw new Response("Identificador de pedido inválido", { status: 400 })
  await companyClient.ensureQueryData(orderQueryOptions(orderId))
  return null
}
export function Component() {
  const { orderId } = useParams()
  return orderId
    ? <OrderCatalogPage />
    : <Alert><AlertDescription>No hay pedidos disponibles para esta sucursal.</AlertDescription></Alert>
}
