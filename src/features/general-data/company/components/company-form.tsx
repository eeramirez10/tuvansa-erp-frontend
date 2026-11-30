import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useRef, type FormEvent, type ReactNode } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { apiErrorCode } from "@/shared/api/api-error"
import { Button } from "@/shared/ui/button"
import { SettingsField, SettingsGroup } from "../../components/settings-field"
import { AccessError } from "../../users/components/directory-controls"
import { companyFormSchema, companyKey, type CompanyForm } from "../logic"
import type { CompanySection } from "../model"
import { saveCompanySection } from "../services/company-service"

export function CompanyForm({ data, editing, onCancel, onSaved, onReload, onSaving, printerAction, formId }: {
  data: CompanySection
  editing: boolean
  onCancel: () => void
  onSaved: () => void
  onReload: () => void
  onSaving: (saving: boolean) => void
  printerAction?: ReactNode
  formId: string
}) {
  const cache = useQueryClient()
  const request = useRef<{ fingerprint: string; key: string }>(undefined)
  const form = useForm<CompanyForm>({ defaultValues: { values: data.values }, resolver: zodResolver(companyFormSchema) })
  const groups = data.fields.reduce((result, field) => {
    const fields = result.get(field.group) ?? []
    result.set(field.group, [...fields, field])
    return result
  }, new Map<string, CompanySection["fields"]>())
  const save = useMutation({
    mutationFn: saveCompanySection,
    onMutate: () => onSaving(true),
    onSettled: () => onSaving(false),
    onSuccess: result => {
      // La sección guardada actualiza datos y consumidores de configuración.
      void cache.invalidateQueries({ queryKey: companyKey })
      if (result.section === "general" || result.section === "currencies") {
        void cache.invalidateQueries({ predicate: query => query.queryKey[0] !== "general-data" })
      }
      onSaved()
    },
  })
  const submit = (event?: FormEvent<HTMLFormElement>) => form.handleSubmit(({ values }) => {
    if (save.isPending) return
    const changes = Object.fromEntries(data.fields.filter(field => !field.readOnly && values[field.key] !== data.values[field.key])
      .map(field => [field.key, values[field.key]]))
    if (Object.keys(changes).length === 0) {
      onCancel()
      return
    }
    const fingerprint = JSON.stringify(changes)
    if (request.current?.fingerprint !== fingerprint) request.current = { fingerprint, key: crypto.randomUUID() }
    save.mutate({ section: data.section, revision: data.revision, values: changes, requestKey: request.current.key })
  })(event)
  const captureFrom = useWatch({ control: form.control, name: "values.captureFrom" })
  const stale = apiErrorCode(save.error) === "COMPANY_REVISION_CONFLICT"

  function fieldControl(field: CompanySection["fields"][number], first = false) {
    return <Controller key={field.key} name={`values.${field.key}`} control={form.control} render={({ field: control }) =>
      <SettingsField definition={field} editing={editing && !save.isPending} update={control.onChange}
        value={field.key === "fiscalFrom" ? captureFrom : control.value} autoFocus={editing && first} />} />
  }

  return <form id={formId} onSubmit={event => void submit(event)} className="grid min-w-0 content-start gap-2"
    onKeyDown={event => {
      if (event.key === "Escape" && editing && !save.isPending) {
        event.preventDefault()
        event.stopPropagation()
        onCancel()
      }
    }}>
    {data.section !== "general" && editing && <div className="flex gap-2">
      <Button type="submit" disabled={save.isPending || stale}>{save.isPending ? "Guardando…" : "Guardar"}</Button>
      <Button type="button" variant="outline" disabled={save.isPending} onClick={onCancel}>Cancelar</Button>
    </div>}
    {save.error && <AccessError error={save.error} retry={stale ? undefined : () => void submit()} />}
    {stale && <Button type="button" className="justify-self-start" variant="outline" onClick={onReload}>Recargar ficha</Button>}
    {data.section === "currencies"
      ? <SettingsGroup title="Monedas" className="grid-cols-2 @xl:grid-cols-2">
          {data.fields.map((field, index) => fieldControl(field, index === 0))}
        </SettingsGroup>
      : [...groups].map(([group, fields], index) => <SettingsGroup key={group} title={group}>
          {fields.map((field, fieldIndex) => fieldControl(field, index === 0 && fieldIndex === 0))}
          {group === "Impresión" && printerAction && <div className="self-end">{printerAction}</div>}
        </SettingsGroup>)}
  </form>
}

