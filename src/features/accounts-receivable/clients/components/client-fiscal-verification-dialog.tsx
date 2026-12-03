import { useId } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { isAxiosError } from "axios"

import { clientFiscalVerificationQueryOptions } from "@/features/accounts-receivable/clients/fiscal-logic"
import type { FiscalValues } from "@/features/accounts-receivable/clients/fiscal-model"
import { verifyClientFiscal } from "@/features/accounts-receivable/clients/services/client-fiscal-service"
import { getApiErrorMessage } from "@/shared/api/api-error"
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { ErpDataDialog, ErpDataDialogBody } from "@/shared/ui/erp-data-dialog"
import { Input } from "@/shared/ui/input"
import { Label } from "@/shared/ui/label"
import { Spinner } from "@/shared/ui/spinner"

const fields: { key: keyof FiscalValues; label: string }[] = [
  { key: "taxId", label: "RFC" },
  { key: "name", label: "Nombre o razón social fiscal" },
  { key: "postalCode", label: "Código postal fiscal" },
  { key: "fiscalRegime", label: "Régimen fiscal" },
]

const providerLabels = {
  "facturandola-sandbox": "Facturándola Sandbox · Consulta de RFC",
  "factura-digital-sandbox": "Factura Digital Sandbox · Cotejo de datos fiscales",
  "factura-digital-production": "Factura Digital Producción · Cotejo de datos fiscales",
} as const

function fieldResult(field: keyof FiscalValues, matched: boolean | null) {
  if (matched === null) return "Sin cotejar"
  if (field === "taxId") return matched ? "Localizado" : "No localizado en la lista consultada"
  return matched ? "Coincide" : "No coincide"
}

export function ClientFiscalVerificationDialog({ clientId, onOpenChange }: {
  clientId: number
  onOpenChange: (open: boolean) => void
}) {
  const fieldId = useId()
  const query = useQuery(clientFiscalVerificationQueryOptions(clientId))
  const verification = useMutation({ mutationFn: (version: string) => verifyClientFiscal(clientId, version) })
  const data = query.data
  const result = verification.data?.data.version === data?.version ? verification.data?.data.fields : undefined
  const conflict = isAxiosError(verification.error) && verification.error.response?.status === 409
  const mode = data?.verificationMode ??
    (data?.sandbox === "facturandola" ? "facturandola-sandbox"
      : data?.sandbox === "factura-digital" ? "factura-digital-sandbox" : null)
  const canVerify = !!data?.verificationAvailable && !Object.keys(data.issues).length &&
    !query.isError && !query.isFetching && !conflict && !verification.isPending

  function reload() {
    verification.reset()
    void query.refetch()
  }

  return (
    <ErpDataDialog title="Verifica fiscal" description="Consulta de datos fiscales guardados" tone="receivable"
      onOpenChange={open => { if (!verification.isPending) onOpenChange(open) }}>
      <ErpDataDialogBody className="grid gap-2 p-3">
        {mode && <p className="text-xs text-muted-foreground">{providerLabels[mode]}</p>}
        {mode === "factura-digital-production" && (
          <p className="text-xs text-muted-foreground">Si los datos coinciden, se usa un crédito del módulo Validador.</p>
        )}
        {query.isPending && <div role="status"><Spinner /> Cargando datos fiscales…</div>}
        {query.isError && <Alert variant="destructive">
          <AlertTitle>No fue posible cargar los datos fiscales</AlertTitle>
          <AlertDescription>{getApiErrorMessage(query.error)}</AlertDescription>
        </Alert>}
        {data && <div className="grid gap-2 sm:grid-cols-2">
          {fields.map(({ key, label }) => (
            <div key={key} className={key === "name" ? "grid gap-1 sm:col-span-2" : "grid gap-1"}>
              <Label htmlFor={fieldId + key}>{label}</Label>
              <Input id={fieldId + key} value={data.values[key]} readOnly aria-invalid={!!data.issues[key]}
                aria-describedby={data.issues[key] || result ? fieldId + key + "-status" : undefined} />
              {(data.issues[key] || result) && (
                <p id={fieldId + key + "-status"} role="status"
                  className={data.issues[key] || result?.[key] === false ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                  {data.issues[key] ?? (result && fieldResult(key, result[key]))}
                </p>
              )}
            </div>
          ))}
        </div>}
        {data && !data.verificationAvailable && <Alert><AlertDescription>La verificación fiscal está deshabilitada.</AlertDescription></Alert>}
        {verification.isError && <Alert variant="destructive">
          <AlertTitle>No se completó la consulta</AlertTitle>
          <AlertDescription>{getApiErrorMessage(verification.error)}</AlertDescription>
        </Alert>}
        <div className="flex flex-wrap justify-end gap-2">
          {(conflict || query.isError) && <Button type="button" size="sm" variant="outline" onClick={reload} disabled={query.isFetching}>Recargar datos</Button>}
          <Button type="button" size="sm" variant="outline" disabled={verification.isPending} onClick={() => onOpenChange(false)}>Cerrar</Button>
          <Button type="button" size="sm" disabled={!canVerify} onClick={() => { if (canVerify && data) verification.mutate(data.version) }}>
            {verification.isPending && <Spinner />}
            {mode === "facturandola-sandbox" ? "Validar RFC" : "Validar datos fiscales"}
          </Button>
        </div>
      </ErpDataDialogBody>
    </ErpDataDialog>
  )
}
