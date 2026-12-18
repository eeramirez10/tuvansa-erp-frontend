import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { Link } from "react-router"

import { paths } from "@/app/router/paths"
import { ClientCollectionDialog } from "@/features/accounts-receivable/clients/components/client-collection-dialog"
import { ClientCollectionReversalDialog } from "@/features/accounts-receivable/clients/components/client-collection-reversal-dialog"
import { ClientPaymentRepDialog } from "@/features/accounts-receivable/clients/components/client-payment-rep-dialog"
import { clientPanelQueryOptions, clientReversibleCollection, collectionRemissionId } from "@/features/accounts-receivable/clients/logic"
import type {
  Client,
  ClientColumnFormat,
  ClientPanelColumn,
  ClientPanelDefinition,
} from "@/features/accounts-receivable/clients/model"
import { useReadOnlyCompany } from "@/features/startup/multicia/active-company"
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { Checkbox } from "@/shared/ui/checkbox"
import { DesktopWindowIdentity } from "@/shared/ui/desktop-window-context"
import {
  ErpDataDialog,
  ErpDataDialogBody,
  ErpDataMetric,
  ErpDataTableViewport,
} from "@/shared/ui/erp-data-dialog"
import { Spinner } from "@/shared/ui/spinner"
import { cn } from "@/shared/utils/cn"
import { ClientClassificationsDialog } from "@/features/accounts-receivable/clients/components/client-classifications-dialog"
import { ClientAnalyticsDialog } from "@/features/accounts-receivable/clients/components/client-analytics-dialog"

type ClientPanelDialogProps = {
  client: Client
  panel: ClientPanelDefinition
  onOpenChange: (open: boolean) => void
}

const numberFormatter = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 4 })
const moneyFormatter = new Intl.NumberFormat("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function pathValue(row: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((value, key) =>
    typeof value === "object" && value !== null ? (value as Record<string, unknown>)[key] : undefined,
  row)
}

function displayValue(value: unknown, format: ClientColumnFormat = "text") {
  if (value === null || value === undefined || value === "") return ""
  if (format === "boolean") return value ? "Sí" : "No"
  if (format === "money" && typeof value === "number") return moneyFormatter.format(value)
  if (format === "number" && typeof value === "number") return numberFormatter.format(value)
  if (format === "date" && typeof value === "string") {
    const date = value.slice(0, 10)
    return /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? new Intl.DateTimeFormat("es-MX", { timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`))
      : value
  }
  if (Array.isArray(value)) return value.map((item) => String(item)).join(" · ")
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

function ClientDataTable({ rows, columns, emptyMessage = "Sin registros para este cliente", collection, reversalSelection, linkPolicies = false }: {
  rows: Array<Record<string, unknown>>
  columns: readonly ClientPanelColumn[]
  emptyMessage?: string
  collection?: { disabled: boolean; open: (remissionId: number, row: Record<string, unknown>) => void }
  reversalSelection?: { id: number | null; disabled: boolean; select: (id: number | null) => void }
  linkPolicies?: boolean
}) {
  const collectionIds = collection ? rows.map(collectionRemissionId) : []
  const showCollection = collectionIds.some((id) => id !== null)

  return (
    <ErpDataTableViewport className="h-[20rem]" axes="xy">
      <table className="w-max min-w-full table-fixed border-collapse text-[9px]/none tabular-nums">
        <colgroup>
          {showCollection && <col className="w-14" />}
          {reversalSelection && <col className="w-10" />}
          {columns.map((column) => <col key={column.key} style={{ width: column.width ?? "6rem" }} />)}
        </colgroup>
        <thead className="sticky top-0 z-10 bg-background">
          <tr className="h-4 border-b border-input">
            {showCollection && <th className="border-r px-1 text-left font-normal" scope="col">Cobro</th>}
            {reversalSelection && <th className="border-r px-1 text-left font-normal" scope="col">Sel.</th>}
            {columns.map((column) => <th className={cn("whitespace-nowrap border-r px-1 text-left font-normal last:border-r-0", column.align === "right" && "text-right", column.align === "center" && "text-center")} key={column.key}>{column.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const remissionId = collectionIds[index]
            const policyId = typeof row.policyId === "number" && Number.isSafeInteger(row.policyId) && row.policyId > 0 ? row.policyId : null
            const reversible = reversalSelection ? clientReversibleCollection(row) : null
            const selected = reversalSelection ? reversible !== null && reversalSelection.id === reversible.id : index === 0
            return (
              <tr className={cn("h-4 hover:bg-muted/50", selected && "bg-module-receivable text-module-receivable-foreground")} key={String(row.id ?? index)}>
                {showCollection && <td className="border-r px-1">
                  {collection && remissionId != null && (
                    <Button aria-label={`Cobrar ${displayValue(row.number)}`} disabled={collection.disabled}
                      onClick={() => collection.open(remissionId, row)} size="xs" type="button" variant="outline">Cobrar</Button>
                  )}
                </td>}
                {reversalSelection && <td className="border-r px-1.5">
                  {reversible && <Checkbox aria-label={`Seleccionar cobro ${reversible.number}`} checked={selected}
                    disabled={reversalSelection.disabled} onCheckedChange={checked => reversalSelection.select(checked ? reversible.id : null)} />}
                </td>}
                {columns.map((column) => {
                  const value = displayValue(pathValue(row, column.key), column.format)
                  return <td className={cn("truncate border-r px-1 last:border-r-0", column.align === "right" && "text-right", column.align === "center" && "text-center")}
                    key={column.key} title={value}>
                    {linkPolicies && value && column.key === "policy" && policyId !== null
                      ? <Link className="underline" to={paths.accountingPolicy(policyId)}>{value}</Link>
                      : value}
                  </td>
                })}
              </tr>
            )
          })}
          {rows.length === 0 && <tr><td className="h-64 text-center text-muted-foreground" colSpan={Math.max(columns.length, 1)}>{emptyMessage}</td></tr>}
        </tbody>
      </table>
    </ErpDataTableViewport>
  )
}

const metricLabels: Record<string, string> = {
  totalBalance: "Saldo total",
  overdueBalance: "Vencido",
  notDueBalance: "Por vencer",
  documentCount: "Documentos",
  overdueDocumentCount: "Docs. vencidos",
  notDueDocumentCount: "Docs. por vencer",
  openingBalance: "Saldo inicial",
  charges: "Cargos",
  credits: "Abonos",
  netMovement: "Movimiento neto",
  closingBalance: "Saldo final",
  movementCount: "Movimientos",
}

function DetailPanel({ detail }: { detail: Record<string, unknown> }) {
  const entries = Object.entries(detail).filter(([key]) => key !== "event")
  const event = typeof detail.event === "object" && detail.event !== null
    ? detail.event as Record<string, unknown>
    : null
  return (
    <div className="grid gap-1 border border-input bg-background p-2 shadow-inner sm:grid-cols-3">
      {entries.map(([key, value]) => (
        <ErpDataMetric key={key} label={metricLabels[key] ?? key} value={displayValue(value, typeof value === "boolean" ? "boolean" : "text")} />
      ))}
      {event && (
        <div className="sm:col-span-3">
          <p className="mb-0.5 px-1">Evento de bloqueo</p>
          <pre className="min-h-24 whitespace-pre-wrap border border-input bg-muted/30 p-1 text-[9px]/tight">{displayValue(event.description)}</pre>
        </div>
      )}
    </div>
  )
}

function GenericClientPanelDialog({ client, panel, onOpenChange }: ClientPanelDialogProps) {
  const readOnly = useReadOnlyCompany()
  const [page, setPage] = useState(1)
  const [activeCollection, setActiveCollection] = useState<{ id: number; number: string; date?: string } | null>(null)
  const [selectedCollectionId, setSelectedCollectionId] = useState<number | null>(null)
  const [activeReversal, setActiveReversal] = useState<number | null>(null)
  const [activeRep, setActiveRep] = useState<{ id: number; number: string } | null>(null)
  const query = useQuery(clientPanelQueryOptions(client.id, panel, page))
  const result = query.data
  const rows = result?.data.items ?? []
  const pagination = result?.pagination
  const pageCount = pagination ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize)) : page
  const paginated = panel.key === "balance" || panel.key === "movements"
  const showReversal = panel.key === "movements" && rows.some(row => clientReversibleCollection(row) !== null)
  const selectedCollection = showReversal ? clientReversibleCollection(rows.find(row => row.id === selectedCollectionId)) : null
  const childOpen = Boolean(activeCollection) || activeReversal !== null || activeRep !== null

  function close(open: boolean) {
    if (!childOpen) onOpenChange(open)
  }

  function openCollection(id: number, row: Record<string, unknown>) {
    const date = displayValue(row.date).slice(0, 10)
    setActiveCollection({ id, number: displayValue(row.number), date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined })
  }

  function changePage(next: number) {
    setSelectedCollectionId(null)
    setPage(next)
  }

  return (
    <>
    <ErpDataDialog className="sm:max-w-[62rem]" description={`${panel.title} para ${client.code}.`} onOpenChange={close} title={panel.title} tone="receivable">
      <ErpDataDialogBody>
        <div className="mb-1 grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)_8rem]">
          <ErpDataMetric label="Cliente" value={client.code} />
          <label className="grid gap-0.5"><span className="px-1">Razón social</span><output className="flex h-4 items-center border border-input bg-background px-1 shadow-inner">{client.name}</output></label>
          <ErpDataMetric label="Saldo" value={moneyFormatter.format(result?.data.client.currentBalance ?? client.totals.currentBalance)} />
        </div>

        {query.isLoading && <div className="grid h-80 place-items-center"><Spinner /></div>}
        {query.isError && <Alert variant="destructive"><AlertTitle>No fue posible abrir la consulta</AlertTitle><AlertDescription>La API no devolvió información para este botón.</AlertDescription></Alert>}
        {result?.data.unavailableReason && <Alert><AlertTitle>Opción sin origen de datos</AlertTitle><AlertDescription>{result.data.unavailableReason}</AlertDescription></Alert>}
        {result?.data.detail && !result.data.unavailableReason && panel.columns.length === 0 && <DetailPanel detail={result.data.detail} />}
        {result && panel.columns.length > 0 && <ClientDataTable columns={panel.columns} rows={rows}
          collection={panel.key === "balance" ? { disabled: readOnly || Boolean(activeCollection) || query.isFetching, open: openCollection } : undefined}
          reversalSelection={showReversal ? { id: selectedCollectionId, disabled: childOpen || query.isFetching, select: setSelectedCollectionId } : undefined}
          linkPolicies={panel.key === "movements"} />}

        {result?.data.secondaryItems && (
          <div className="mt-1">
            <p className="mb-0.5 px-1">Opciones disponibles de agente</p>
            <ClientDataTable columns={[{ key: "code", label: "Código", width: "6rem" }, { key: "number", label: "Número", width: "5rem" }, { key: "description", label: "Descripción", width: "20rem" }]} rows={result.data.secondaryItems} />
          </div>
        )}

        {result?.data.summary && (
          <div className="mt-1 flex max-w-full flex-wrap justify-end gap-1">
            {Object.entries(result.data.summary).map(([key, value]) => (
              <ErpDataMetric key={key} label={metricLabels[key] ?? key} value={typeof value === "number" ? (key.toLowerCase().includes("count") ? numberFormatter.format(value) : moneyFormatter.format(value)) : displayValue(value)} />
            ))}
          </div>
        )}

        <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
          <div className="flex flex-wrap items-center gap-1">
            <span className="px-1 text-muted-foreground">{pagination ? `${pagination.total} registro(s)` : ""}</span>
            {showReversal && <Button disabled={!selectedCollection || childOpen || query.isFetching || (readOnly && !selectedCollection.reversal)}
              onClick={() => { if (selectedCollection) setActiveReversal(selectedCollection.id) }}
              size="xs" type="button" variant="outline">
              {selectedCollection?.reversal ? "Ver reversión" : "Revertir PA"}
            </Button>}
            {selectedCollection?.reversal && <span className="flex items-center gap-1" role="status">
              PA revertido
              <Link className="underline underline-offset-2" to={paths.accountingPolicy(selectedCollection.reversal.id)}>
                Póliza {selectedCollection.reversal.policyNumber}
              </Link>
            </span>}
            {showReversal && client.code === "FDTEST" && <Button disabled={!selectedCollection || !!selectedCollection.reversal || childOpen || query.isFetching}
              onClick={() => { if (selectedCollection) setActiveRep(selectedCollection) }} size="xs" type="button" variant="outline">Timbrar complemento de pago</Button>}
          </div>
          {paginated && (pageCount > 1 || page > 1) && <div className="flex items-center gap-1">
            <Button disabled={page <= 1 || query.isFetching || childOpen} onClick={() => changePage(page - 1)}
              size="xs" type="button" variant="outline">Anterior</Button>
            <span>Página {page} de {Math.max(page, pageCount)}</span>
            <Button disabled={page >= pageCount || query.isFetching || childOpen} onClick={() => changePage(page + 1)}
              size="xs" type="button" variant="outline">Siguiente</Button>
            {pageCount > 2 && <Button disabled={page >= pageCount || query.isFetching || childOpen}
              onClick={() => changePage(pageCount)} size="xs" type="button" variant="outline">Última</Button>}
          </div>}
          <Button disabled={childOpen} onClick={() => close(false)} size="xs" variant="outline">✓ OK</Button>
        </div>
      </ErpDataDialogBody>
    </ErpDataDialog>
    {activeCollection && <DesktopWindowIdentity id={`clients:${client.id}:collections:${activeCollection.id}`}>
      <ClientCollectionDialog clientId={client.id} remissionId={activeCollection.id} remissionNumber={activeCollection.number}
        remissionDate={activeCollection.date} onClose={() => setActiveCollection(null)} onSaved={({ remaining }) => {
          setActiveCollection(null)
          if (remaining === 0 && page > 1 && rows.length === 1) setPage(page - 1)
        }} />
    </DesktopWindowIdentity>}
    {activeReversal !== null && <DesktopWindowIdentity id={`clients:${client.id}:collection-reversal:${activeReversal}`}>
      <ClientCollectionReversalDialog clientId={client.id} collectionId={activeReversal} onClose={() => setActiveReversal(null)} />
    </DesktopWindowIdentity>}
    {activeRep && <DesktopWindowIdentity id={`clients:${client.id}:collection-rep:${activeRep.id}`}>
      <ClientPaymentRepDialog clientId={client.id} collectionId={activeRep.id} number={activeRep.number} readOnly={readOnly} onClose={() => setActiveRep(null)} />
    </DesktopWindowIdentity>}
    </>
  )
}

export function ClientPanelDialog(props: ClientPanelDialogProps) {
  if (props.panel.key === "client-analytics") {
    return <ClientAnalyticsDialog onOpenChange={props.onOpenChange} />
  }

  if (props.panel.key === "classifications") {
    return <ClientClassificationsDialog client={props.client} onOpenChange={props.onOpenChange} />
  }

  return <GenericClientPanelDialog {...props} />
}
