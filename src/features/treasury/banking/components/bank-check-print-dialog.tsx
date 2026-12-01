import { useMutation, useQuery } from "@tanstack/react-query"

import { buildBankCheckPrintDocument } from "@/features/treasury/banking/components/bank-check-print-document"
import { bankAccountKeys } from "@/features/treasury/banking/logic"
import type { BankAccount } from "@/features/treasury/banking/model"
import { getBankReconciliationCheck } from "@/features/treasury/banking/services/bank-account-service"
import { getApiErrorMessage } from "@/shared/api/api-error"
import { Alert, AlertDescription } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { ErpDataDialog, ErpDataDialogBody } from "@/shared/ui/erp-data-dialog"
import { Spinner } from "@/shared/ui/spinner"
import { printHtmlDocument } from "@/shared/utils/print-html-document"

export function BankCheckPrintDialog({ account, movementId, onClose }: {
  account: BankAccount
  movementId: number
  onClose: () => void
}) {
  const check = useQuery({
    queryKey: [...bankAccountKeys.panel(account.id, "reconciliation"), "check-print", movementId],
    queryFn: ({ signal }) => getBankReconciliationCheck(account.id, movementId, signal),
    refetchOnMount: "always",
    retry: false,
  })
  const print = useMutation({
    mutationFn: async (preview: string) => {
      const current = await getBankReconciliationCheck(account.id, movementId)
      const document = buildBankCheckPrintDocument(current, account)
      if (preview !== document) throw new Error("El cheque cambió. Vuelve a abrir la vista previa para revisarlo.")
      await printHtmlDocument(document, "Cheque bancario")
    },
  })
  const data = !check.isFetching && !check.isError ? check.data : undefined
  const html = data ? buildBankCheckPrintDocument(data, account) : undefined
  const error = print.error ?? check.error

  return (
    <ErpDataDialog defaultWidth={800} description={account.code} title="Imprimir Cheque" tone="banking"
      onOpenChange={(open) => { if (!open && !print.isPending) onClose() }}>
      <ErpDataDialogBody className="grid gap-2">
        {check.isFetching && <div className="grid h-32 place-items-center"><Spinner /></div>}
        {error && <Alert variant="destructive"><AlertDescription>{getApiErrorMessage(error)}</AlertDescription></Alert>}
        {html && <iframe className="h-[min(56vh,36rem)] w-full rounded-sm border bg-white" sandbox=""
          srcDoc={html} title="Vista previa de cheque" />}
        <div className="flex justify-end gap-1">
          <Button disabled={print.isPending} onClick={onClose} size="sm" type="button" variant="outline">Cerrar</Button>
          <Button disabled={!html || print.isPending || print.isError} onClick={() => { if (html) print.mutate(html) }} size="sm" type="button">
            {print.isPending && <Spinner />}Imprimir
          </Button>
        </div>
      </ErpDataDialogBody>
    </ErpDataDialog>
  )
}
