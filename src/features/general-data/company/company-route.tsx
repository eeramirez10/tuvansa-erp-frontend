import { useQuery } from "@tanstack/react-query"
import { useRef, useState } from "react"
import { useMatch, useNavigate } from "react-router"
import { paths } from "@/app/router/paths"
import { Alert, AlertDescription } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { selectRestoreDesktopWindow, useDesktopWindowStore } from "@/shared/ui/desktop-window-store"
import { ErpDataDialog } from "@/shared/ui/erp-data-dialog"
import { PageLoadingSkeleton } from "@/shared/ui/page-loading-skeleton"
import { Spinner } from "@/shared/ui/spinner"
import { AccessError } from "../users/components/directory-controls"
import { WebAccessGate } from "../users/components/web-access-gate"
import { CompanyForm } from "./components/company-form"
import { companyOptions, companySectionOptions } from "./logic"
import { companyActionGroups, integrationNotices, type CompanyAction, type CompanySection, type CompanySectionName } from "./model"

const mainForm = "datos-empresa-form"
const sectionTitles = {
  currencies: "Monedas", accounts: "Cuentas", address: "Dirección", "special-parameters": "Parámetros Esp.",
  "commission-volume": "Vol. Comisiones", "inventory-specifications": "Especific Inv.",
}
type Subsection = Exclude<CompanySectionName, "general">
type Integration = keyof typeof integrationNotices

function CompanySectionWindow({ section, close }: { section: Subsection; close: () => void }) {
  const query = useQuery(companySectionOptions(section))
  const [draft, setDraft] = useState<CompanySection>()
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(false)
  const stopEditing = () => setDraft(undefined)
  return <ErpDataDialog title={sectionTitles[section]} windowId={`general-data-company:${section}`} keepMounted
    description="Configuración de la empresa" defaultWidth={650} defaultHeight={530} fillHeight
    onOpenChange={() => { if (!saving) close() }}>
    <div className="@container grid gap-2 p-2 text-xs">
      {query.isPending && <p role="status"><Spinner /> Consultando configuración</p>}
      {query.error && <AccessError error={query.error} retry={() => void query.refetch()} />}
      {query.data && <>
        {!draft && <Button className="justify-self-start" type="button" variant="outline"
          onClick={() => { setNotice(false); setDraft(query.data) }}>Editar</Button>}
        {notice && <p role="status">Configuración guardada.</p>}
        <CompanyForm key={draft ? "edit" : query.data.revision} data={draft ?? query.data} editing={Boolean(draft)}
          formId={`company-form-${section}`} onCancel={stopEditing} onSaved={() => { stopEditing(); setNotice(true) }}
          onReload={() => { stopEditing(); void query.refetch() }} onSaving={setSaving} />
      </>}
    </div>
  </ErpDataDialog>
}

function CompanyWorkWindow({ contextual }: { contextual: boolean }) {
  const query = useQuery(companyOptions(contextual))
  const navigate = useNavigate()
  const restoreWindow = useDesktopWindowStore(selectRestoreDesktopWindow)
  const [draft, setDraft] = useState<CompanySection>()
  const [saving, setSaving] = useState(false)
  const editing = Boolean(draft)
  const [openSections, setOpenSections] = useState<Subsection[]>([])
  const [notice, setNotice] = useState("")
  const [integration, setIntegration] = useState<Integration>()
  const editButton = useRef<HTMLButtonElement>(null)
  const company = query.data

  const stopEditing = (saved = false) => {
    setDraft(undefined)
    if (saved) setNotice("Datos de la empresa guardados.")
    requestAnimationFrame(() => editButton.current?.focus())
  }
  const run = (action: CompanyAction) => {
    setNotice("")
    if (action in integrationNotices) {
      setIntegration(action as Integration)
      return
    }
    setIntegration(undefined)
    if (action === "general") setDraft(company)
    else {
      restoreWindow(`general-data-company:${action}`)
      setOpenSections(current => current.includes(action as Subsection) ? current : [...current, action as Subsection])
    }
  }

  if (query.isPending) return <PageLoadingSkeleton />

  return <>
    <ErpDataDialog title="Datos de la empresa" windowId="general-data-company" keepMounted primary
      description="Configuración, periodos de captura y datos de sistema" defaultWidth={960} defaultHeight={690} fillHeight
      onOpenChange={() => { if (!saving) void navigate(paths.home) }}>
      <div className="@container h-full min-h-0 p-2 text-xs">
        <div className="grid h-full min-h-0 content-start gap-2 overflow-auto @2xl:grid-cols-[9rem_minmax(0,1fr)] @2xl:overflow-hidden">
          <aside aria-label="Acciones de la empresa" className="h-fit rounded-md border bg-card">
            <h3 className="border-b bg-primary/10 px-2 py-1.5 text-xs font-semibold text-primary">Acciones</h3>
            <div className="grid gap-2 p-2">
              {companyActionGroups.map((group, index) => <div key={group[0].id} className="flex flex-wrap gap-1 @2xl:flex-col">
                {index === 0 && editing && <div className="flex flex-wrap gap-1 @2xl:flex-col">
                  <Button type="submit" disabled={saving} form={mainForm}>{saving ? "Guardando…" : "Guardar"}</Button>
                  <Button type="button" variant="outline" disabled={saving} onClick={() => stopEditing()}>Cancelar</Button>
                </div>}
                {group.filter(action => !editing || action.id !== "general").map(action => {
                  const isIntegration = action.id in integrationNotices
                  return <Button key={action.id} type="button" variant="outline"
                    ref={action.id === "general" ? editButton : undefined}
                    disabled={editing || !company || (!isIntegration && !company.actions[action.id])}
                    onClick={() => run(action.id)}>{action.label}</Button>
                })}
              </div>)}
            </div>
          </aside>
          <div className="min-h-0 min-w-0 px-0.5 @2xl:overflow-y-auto" aria-label="Ficha de la empresa" tabIndex={0}>
            {query.error && <AccessError error={query.error} retry={() => void query.refetch()} />}
            {notice && <p role="status" className="mb-2 text-primary">{notice}</p>}
            {integration && <Alert className="mb-2"><AlertDescription>{integrationNotices[integration]}
              {company && !company.actions[integration] && " Tu grupo requiere permiso para usar esta acción."}
            </AlertDescription></Alert>}
            {company && <CompanyForm data={draft ?? company} key={draft ? "edit" : company.revision} editing={editing} formId={mainForm}
              onCancel={() => stopEditing()} onSaved={() => stopEditing(true)}
              onReload={() => { stopEditing(); void query.refetch() }} onSaving={setSaving}
              printerAction={<Button type="button" variant="outline" disabled={editing} onClick={() => run("tty")}>TTY.DRV</Button>} />}
          </div>
        </div>
      </div>
    </ErpDataDialog>
    {openSections.map(section => <CompanySectionWindow key={section} section={section}
      close={() => setOpenSections(current => current.filter(item => item !== section))} />)}
  </>
}

export function Component() {
  const contextual = Boolean(useMatch(paths.companyDetails))
  return <WebAccessGate capability={contextual ? "companyDetails" : "generalData"}>
    {() => <CompanyWorkWindow contextual={contextual} />}
  </WebAccessGate>
}

