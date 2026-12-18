import { useQuery } from "@tanstack/react-query"
import { useCallback } from "react"

import { sandboxInvoicePrintFormat } from "@/features/sales/invoicing/constants"
import { invoicePanelQueryOptions, sandboxInvoicePdfQueryOptions } from "@/features/sales/invoicing/logic"
import type { Invoice } from "@/features/sales/invoicing/model"
import { Alert, AlertAction, AlertDescription } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { ErpDataDialog, ErpDataDialogBody } from "@/shared/ui/erp-data-dialog"
import { Spinner } from "@/shared/ui/spinner"
import { downloadFile } from "@/shared/utils/download-file"

export function InvoiceSandboxPrintDialog({ invoice, onOpenChange }: {
  invoice: Invoice
  onOpenChange: (open: boolean) => void
}) {
  const print = useQuery({ ...invoicePanelQueryOptions(invoice.id, "print"), refetchOnMount: "always" })
  const sandbox = print.data?.sandboxStamping
  const words = print.data?.summary?.amountInWords
  const printable = print.data?.available && print.data.summary?.format === sandboxInvoicePrintFormat
    && sandbox?.state === "stamped" && typeof words === "string" && Boolean(sandbox.uuid)
  const pdf = useQuery(sandboxInvoicePdfQueryOptions(
    invoice, printable ? sandbox?.uuid ?? "" : "", typeof words === "string" ? words : "", sandbox?.provider, print.data?.printCompany,
  ))
  const blob = printable ? pdf.data : undefined
  const pending = print.isPending || (printable && pdf.isPending)
  const failed = print.isLoadingError || (printable && pdf.isLoadingError)
  const loadPdf = useCallback((frame: HTMLIFrameElement | null) => {
    if (!frame || !blob) return
    const url = URL.createObjectURL(blob)
    frame.src = url
    return () => URL.revokeObjectURL(url)
  }, [blob])

  return (
    <ErpDataDialog title="Imprimir factura" description={invoice.number} tone="sales"
      defaultWidth={940} defaultHeight={640} fillHeight onOpenChange={onOpenChange}>
      <ErpDataDialogBody className="flex min-h-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
          <span><strong>{invoice.number}</strong>{sandbox && ` · Formato Omnis ${sandboxInvoicePrintFormat} · Sin validez fiscal`}</span>
          {blob && <Button size="xs" variant="outline" onClick={() => downloadFile(blob, `${invoice.number}-${sandboxInvoicePrintFormat}-sandbox.pdf`)}>
            Descargar PDF
          </Button>}
        </div>
        {pending && <div className="flex flex-1 items-center justify-center"><Spinner aria-label="Cargando PDF" /></div>}
        {failed && <Alert variant="destructive">
          <AlertDescription>No se pudo cargar el PDF de la factura.</AlertDescription>
          <AlertAction>
            <Button size="xs" variant="outline" onClick={() => { void (printable ? pdf.refetch() : print.refetch()) }}>
              Reintentar
            </Button>
          </AlertAction>
        </Alert>}
        {!pending && !failed && !printable && <Alert role="status">
          <AlertDescription>
            {sandbox
              ? "El PDF está disponible cuando la factura tiene un timbre de prueba confirmado."
              : "La factura está pendiente de timbrado fiscal."}
          </AlertDescription>
        </Alert>}
        {blob && <iframe ref={loadPdf} title={`PDF de la factura ${invoice.number}`}
          className="min-h-0 w-full flex-1 rounded-sm border bg-white" />}
      </ErpDataDialogBody>
    </ErpDataDialog>
  )
}
