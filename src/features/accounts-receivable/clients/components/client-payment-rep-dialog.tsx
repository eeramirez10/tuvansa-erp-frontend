import { useMutation, useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { apiClient } from "@/shared/api/api-client"
import { getApiErrorMessage } from "@/shared/api/api-error"
import { Alert, AlertDescription } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { ErpDataDialog, ErpDataDialogBody, ErpDataMetric } from "@/shared/ui/erp-data-dialog"
import { Spinner } from "@/shared/ui/spinner"

type Rep = {
  state: "ready" | "sending" | "uncertain" | "rejected" | "stamped"
  number: string | null
  uuid: string | null
  reason: string | null
  canSubmit: boolean
  payment: { Monto: string; DoctoRelacionado: { IdDocumento: string; NumParcialidad: string; ImpSaldoAnt: string; ImpPagado: string; ImpSaldoInsoluto: string }[] } | null
}

const labels = { ready: "Pendiente", sending: "En proceso", uncertain: "Pendiente de confirmación fiscal", rejected: "Rechazado", stamped: "Timbrado" }

export function ClientPaymentRepDialog({ clientId, collectionId, number, readOnly, onClose }: {
  clientId: number; collectionId: number; number: string; readOnly: boolean; onClose: () => void
}) {
  const path = `/accounts-receivable/clients/${clientId}/collections/${collectionId}/rep`
  const query = useQuery({ queryKey: ["client-payment-rep", clientId, collectionId], queryFn: async () =>
    (await apiClient.get<{ data: Rep }>(path)).data.data, refetchOnMount: "always" })
  const mutation = useMutation({ mutationFn: async () => (await apiClient.post<{ data: Rep }>(path, {}, { timeout: 200_000 })).data.data,
    onSettled: () => { void query.refetch() } })
  const rep = query.data
  const document = rep?.payment?.DoctoRelacionado[0]

  async function download(format: "xml" | "pdf") {
    try {
      const response = await apiClient.get<Blob>(`${path}/${format}`, { responseType: "blob" })
      const url = URL.createObjectURL(response.data)
      const link = window.document.createElement("a")
      link.href = url
      link.download = `${rep?.number}-sandbox.${format}`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) { toast.error(getApiErrorMessage(error)) }
  }

  return <ErpDataDialog title="Complemento de pago (REP 2.0)" description="Factura Digital Sandbox" tone="receivable" onOpenChange={open => { if (!open && !mutation.isPending) onClose() }}>
    <ErpDataDialogBody>
      <div className="grid gap-2">
        <ErpDataMetric label="Cobro" value={number} />
        {query.isLoading && <Spinner />}
        {query.isError && <Alert variant="destructive"><AlertDescription>{getApiErrorMessage(query.error)}</AlertDescription></Alert>}
        {rep && <>
          <ErpDataMetric label="Estado" value={labels[rep.state]} />
          {rep.number && <ErpDataMetric label="Folio REP" value={rep.number} />}
          {rep.uuid && <ErpDataMetric label="UUID" value={rep.uuid} />}
          {document && <div className="grid grid-cols-2 gap-1">
            <ErpDataMetric label="Parcialidad" value={document.NumParcialidad} />
            <ErpDataMetric label="Saldo anterior" value={document.ImpSaldoAnt} />
            <ErpDataMetric label="Importe pagado" value={document.ImpPagado} />
            <ErpDataMetric label="Saldo insoluto" value={document.ImpSaldoInsoluto} />
          </div>}
          {rep.reason && <Alert><AlertDescription>{rep.reason}</AlertDescription></Alert>}
        </>}
        {mutation.isError && <Alert variant="destructive"><AlertDescription>{getApiErrorMessage(mutation.error)}</AlertDescription></Alert>}
        <div className="flex flex-wrap justify-end gap-1">
          {rep?.state === "stamped" && <>
            <Button size="sm" variant="outline" onClick={() => void download("xml")}>Descargar XML</Button>
            <Button size="sm" variant="outline" onClick={() => void download("pdf")}>Descargar PDF</Button>
          </>}
          <Button size="sm" variant="outline" disabled={mutation.isPending} onClick={onClose}>Cerrar</Button>
          {rep?.canSubmit && !readOnly && <Button size="sm" disabled={mutation.isPending || query.isFetching} onClick={() => mutation.mutate()}>
            {mutation.isPending && <Spinner />}{rep.state === "ready" ? "Timbrar complemento de pago" : "Reintentar"}
          </Button>}
        </div>
      </div>
    </ErpDataDialogBody>
  </ErpDataDialog>
}
