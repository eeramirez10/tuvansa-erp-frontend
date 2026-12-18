import { queryOptions } from "@tanstack/react-query"
import type { Invoice, InvoicePanelKey, InvoicePrintCompany, SandboxInvoiceStamp } from "@/features/sales/invoicing/model"
import {
  getFirstInvoice,
  getInvoice,
  getInvoiceByNumber,
  getInvoiceFromOrderPreview,
  getInvoicePanel,
  getRemissionCancellationPreview,
  getSandboxStampedXml,
  searchInvoices,
  type InvoiceSearchCriteria,
} from "@/features/sales/invoicing/services/invoice-service"

export const exchangeRateFormat = new Intl.NumberFormat("es-MX", { minimumFractionDigits: 4, maximumFractionDigits: 8 })

function isLocalBillingDocument(id: number) {
  return id >= 7_100_000_000_000 && id <= 7_100_099_999_998
}

export function isLocalRemission({ id, cfdStatus }: Pick<Invoice, "id" | "cfdStatus">) {
  return isLocalBillingDocument(id) && cfdStatus === "0"
}

export function isPendingWebInvoice({ id, cfdStatus, folio, canceled }: Invoice) {
  return isLocalBillingDocument(id) && cfdStatus === "1" && !folio && !canceled
}

export const invoiceKeys = {
  all: ["sales", "invoices"] as const,
  detail: (invoiceId: number) => [...invoiceKeys.all, "detail", invoiceId] as const,
  first: () => [...invoiceKeys.all, "first"] as const,
  byNumber: (invoiceNumber: string) => [...invoiceKeys.all, "by-number", invoiceNumber] as const,
  search: (criteria: InvoiceSearchCriteria) => [...invoiceKeys.all, "search", criteria] as const,
  fromOrder: (orderNumber: string) => [...invoiceKeys.all, "from-order", orderNumber] as const,
  remissionCancellation: (id: number) => [...invoiceKeys.detail(id), "cancel-remission"] as const,
  sandboxPdf: (id: number, uuid: string) => [...invoiceKeys.detail(id), "sandbox-pdf", uuid] as const,
  panel: (invoiceId: number, key: InvoicePanelKey) =>
    [...invoiceKeys.detail(invoiceId), "panel", key] as const,
  truckSettlementPosting: (invoiceId: number) => [...invoiceKeys.panel(invoiceId, "truck-settlement"), "posting"] as const,
}

export const invoiceQueryOptions = (invoiceId: number) => queryOptions({
  queryKey: invoiceKeys.detail(invoiceId),
  queryFn: ({ signal }) => getInvoice(invoiceId, signal),
})

export const firstInvoiceQueryOptions = () => queryOptions({
  queryKey: invoiceKeys.first(),
  queryFn: ({ signal }) => getFirstInvoice(signal),
})

export const invoiceByNumberQueryOptions = (invoiceNumber: string) => queryOptions({
  queryKey: invoiceKeys.byNumber(invoiceNumber),
  queryFn: ({ signal }) => getInvoiceByNumber(invoiceNumber, signal),
})

export const invoiceSearchQueryOptions = (criteria: InvoiceSearchCriteria) => queryOptions({
  queryKey: invoiceKeys.search(criteria),
  queryFn: ({ signal }) => searchInvoices(criteria, signal),
})

export const invoicePanelQueryOptions = (invoiceId: number, key: InvoicePanelKey) => queryOptions({
  queryKey: invoiceKeys.panel(invoiceId, key),
  queryFn: ({ signal }) => getInvoicePanel(invoiceId, key, signal),
})

export const sandboxInvoicePdfQueryOptions = (invoice: Invoice, uuid: string, words: string, provider: SandboxInvoiceStamp["provider"], company?: InvoicePrintCompany) => queryOptions({
  queryKey: [...invoiceKeys.sandboxPdf(invoice.id, uuid), provider ?? null, company ?? null],
  queryFn: async ({ signal }) => {
    const [{ createOmnisInvoicePdf }, xml] = await Promise.all([
      import("@/features/sales/invoicing/components/invoice-omnis-print-pdf"),
      getSandboxStampedXml(invoice.id, signal),
    ])
    return createOmnisInvoicePdf(xml, invoice, uuid, words, provider, company)
  },
  enabled: Boolean(uuid && words),
  gcTime: 0,
  retry: false,
})

export const invoiceFromOrderQueryOptions = (orderNumber: string) => queryOptions({
  queryKey: invoiceKeys.fromOrder(orderNumber),
  queryFn: ({ signal }) => getInvoiceFromOrderPreview(orderNumber, signal),
  enabled: orderNumber !== "",
  gcTime: 0,
  refetchOnMount: "always",
  refetchOnWindowFocus: false,
  retry: false,
})

export const remissionCancellationQueryOptions = (invoiceId: number) => queryOptions({
  queryKey: invoiceKeys.remissionCancellation(invoiceId),
  queryFn: ({ signal }) => getRemissionCancellationPreview(invoiceId, signal),
  refetchOnMount: "always",
  retry: false,
})
