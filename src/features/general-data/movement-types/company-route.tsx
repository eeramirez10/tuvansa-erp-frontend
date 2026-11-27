import { useQuery } from "@tanstack/react-query"
import { useMatch } from "react-router"
import { WebAccessGate } from "@/features/general-data/users/components/web-access-gate"
import { AccessError } from "@/features/general-data/users/components/directory-controls"
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card"
import { Spinner } from "@/shared/ui/spinner"
import { paths } from "@/app/router/paths"
import { companyOptions } from "./logic"

const date = (value: string | null) => value ? value.split("-").reverse().join("/") : "—"

function CompanyDetails({ contextual }: { contextual: boolean }) {
  const query = useQuery(companyOptions(contextual))
  const company = query.data
  return (
    <Card className="mx-auto w-full max-w-4xl">
      <CardHeader className="border-b bg-muted/35"><CardTitle>Datos de la empresa</CardTitle></CardHeader>
      <CardContent>
        {query.isPending && <p role="status" className="flex items-center gap-2"><Spinner />Consultando empresa</p>}
        {query.isError && <AccessError error={query.error} retry={() => void query.refetch()} />}
        {company && <div className="grid gap-4">
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <CompanyField className="col-span-2" label="Razón social" value={company.name} />
            <CompanyField label="Alias" value={company.alias} />
            <CompanyField label="Alta" value={date(company.createdAt)} />
            <CompanyField label="Almacén" value={company.warehouse} />
            <CompanyField label="Moneda" value={company.currency} />
            <CompanyField label="Tasa IVA" value={`${company.vatRate} %`} />
            <CompanyField label="Último cierre" value={date(company.lastClosedAt)} />
          </dl>
          <div className="grid gap-2 sm:grid-cols-3">
            <CompanyGroup title="Tipos de movimiento">
              <CompanyField label="Factura" value={company.invoiceType} />
              <CompanyField label="N. C." value={company.creditNoteType} />
            </CompanyGroup>
            <CompanyGroup title="Fechas de captura">
              <CompanyField label="Del" value={date(company.captureFrom)} />
              <CompanyField label="Al" value={date(company.captureUntil)} />
            </CompanyGroup>
            <CompanyGroup title="Ejercicio">
              <CompanyField label="Del" value={date(company.fiscalFrom)} />
              <CompanyField label="Al" value={date(company.fiscalUntil)} />
            </CompanyGroup>
          </div>
        </div>}
      </CardContent>
    </Card>
  )
}

function CompanyGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return <fieldset className="rounded-md border px-2 pb-2">
    <legend className="px-1 text-xs font-medium">{title}</legend>
    <dl className="grid grid-cols-2 gap-2">{children}</dl>
  </fieldset>
}

function CompanyField({ label, value, className }: { label: string; value: string; className?: string }) {
  return <div className={className}>
    <dt className="mb-1 text-xs text-muted-foreground">{label}</dt>
    <dd className="min-h-7 rounded-md border bg-muted/30 px-2 py-1 text-sm">{value || "—"}</dd>
  </div>
}

export function Component() {
  const contextual = Boolean(useMatch(paths.companyDetails))
  return <WebAccessGate capability={contextual ? "companyDetails" : "generalData"}>
    {() => <CompanyDetails contextual={contextual} />}
  </WebAccessGate>
}
