import type { LoaderFunctionArgs } from "react-router"
import { redirect, useParams } from "react-router"
import { getCompanyQueryClient } from "@/app/providers/query-client"
import { paths } from "@/app/router/paths"
import {
  firstInvoiceQueryOptions,
  invoiceKeys,
  invoiceQueryOptions,
} from "@/features/sales/invoicing/logic"
import { InvoiceCatalogPage } from "@/features/sales/invoicing/pages/invoice-catalog-page"
import { Alert, AlertDescription } from "@/shared/ui/alert"

export async function loader({ params }: LoaderFunctionArgs) {
  const queryClient = getCompanyQueryClient()
  if (params.invoiceId === undefined) {
    const invoice = await queryClient.ensureQueryData(firstInvoiceQueryOptions())
    if (!invoice) return null
    queryClient.setQueryData(invoiceKeys.detail(invoice.id), invoice)
    return redirect(paths.salesInvoice(invoice.id))
  }

  const invoiceId = Number(params.invoiceId)
  if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
    throw new Response("Identificador de factura inválido", { status: 400 })
  }
  await queryClient.ensureQueryData(invoiceQueryOptions(invoiceId))
  return null
}

export function Component() {
  const { invoiceId } = useParams()
  return invoiceId
    ? <InvoiceCatalogPage />
    : <Alert><AlertDescription>No hay facturas disponibles para esta sucursal.</AlertDescription></Alert>
}
