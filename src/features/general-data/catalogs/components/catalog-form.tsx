import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { useId, useRef, type FormEvent } from "react"
import { Controller, useForm } from "react-hook-form"
import { apiErrorCode } from "@/shared/api/api-error"
import { Button } from "@/shared/ui/button"
import { Alert, AlertDescription } from "@/shared/ui/alert"
import { SettingsField, SettingsGroup } from "../../components/settings-field"
import { AccessError } from "../../users/components/directory-controls"
import { catalogFormSchema, type CatalogDetail, type CatalogEditor, type CatalogFilter, type CatalogForm as FormValues,
  type CatalogKind, type CatalogRecord, type CatalogSchema } from "../model"
import { saveCatalog } from "../services/catalog-service"

const codeLabels: Partial<Record<CatalogKind, string>> = {
  units: "Unidad", parameters: "Número", families: "Número", warehouses: "Almacén", "cost-centers": "C. de Costo",
}

export function CatalogForm({ kind, filter, schema, record, editor, cancel, saved, reload }: {
  kind: CatalogKind
  filter: CatalogFilter
  schema: CatalogSchema
  record?: CatalogDetail
  editor?: CatalogEditor
  cancel: () => void
  saved: (record: CatalogRecord) => void
  reload: () => void
}) {
  const source = editor && editor.mode !== "create" ? editor.record : record
  const editing = editor !== undefined
  const removing = editor?.mode === "remove"
  const newKey = editor?.mode === "create" || editor?.mode === "duplicate"
  const request = useRef<{ fingerprint: string; key: string }>(undefined)
  const formId = useId()
  const form = useForm<FormValues>({
    defaultValues: {
      code: newKey ? "" : (source?.code ?? ""),
      fields: Object.fromEntries(schema.fields.map(field => [field.key,
        field.key === "CATMULTICIA" ? (source?.company ?? filter.companyId) : source?.fields[field.key] ??
          (field.type === "boolean" ? false : field.type === "date" || field.type === "datetime" ? null
            : field.type === "choice" || field.type === "number" ? 0 : "")])),
    },
    resolver: zodResolver(catalogFormSchema),
  })
  const groups = schema.fields.reduce((result, field) => {
    const fields = result.get(field.section) ?? []
    result.set(field.section, [...fields, field])
    return result
  }, new Map<string, CatalogSchema["fields"]>())
  const mutation = useMutation({
    mutationFn: (input: Parameters<typeof saveCatalog>[1]) => saveCatalog(kind, input),
    onSuccess: saved,
  })
  const description = schema.fields[0]?.key
  const maximum = kind === "families" ? 3 : schema.codeLength
  const stale = apiErrorCode(mutation.error) === "CATALOG_REVISION_CONFLICT"
  const submit = (event?: FormEvent<HTMLFormElement>) => form.handleSubmit(({ fields, code }) => {
    if (!editor || mutation.isPending) return
    if (newKey && !code.trim()) {
      form.setError("code", { message: "Captura la clave." })
      return
    }
    if (!removing && description && (newKey || fields[description] !== source?.fields[description])
      && !String(fields[description] ?? "").trim()) {
      form.setError(`fields.${description}`, { message: "Captura la descripción." })
      return
    }
    const changes = Object.fromEntries(schema.fields.filter(field => !field.readOnly &&
      (editor.mode === "create" || fields[field.key] !== source?.fields[field.key]))
      .map(field => [field.key, fields[field.key]]))
    if (editor.mode === "edit" && Object.keys(changes).length === 0) { cancel(); return }
    const fingerprint = JSON.stringify([code, changes])
    if (request.current?.fingerprint !== fingerprint) request.current = { fingerprint, key: crypto.randomUUID() }
    const common = { requestKey: request.current.key, companyId: filter.companyId }
    if (editor.mode === "create") {
      mutation.mutate({ ...common, mode: "create", code, fields: changes, group: filter.group ?? schema.defaultGroup, module: filter.module })
    } else {
      const identity = { ...common, id: editor.record.id, revision: editor.record.revision }
      switch (editor.mode) {
        case "edit": mutation.mutate({ ...identity, mode: "edit", fields: changes }); break
        case "duplicate": mutation.mutate({ ...identity, mode: "duplicate", code, fields: changes }); break
        case "remove": mutation.mutate({ ...identity, mode: "remove" }); break
      }
    }
  })(event)

  return <form id={formId} onSubmit={event => void submit(event)} className="grid min-w-0 content-start gap-2"
    onKeyDown={event => {
      if (event.key === "Escape" && editing && !mutation.isPending) {
        event.preventDefault()
        event.stopPropagation()
        cancel()
      }
    }}>
    {editing && <div className="flex gap-2">
      <Button type="submit" variant={removing ? "destructive" : "default"} disabled={mutation.isPending || stale} autoFocus={removing}>
        {mutation.isPending ? "Guardando…" : removing ? "Confirmar baja" : "Guardar"}</Button>
      <Button type="button" variant="outline" onClick={cancel} disabled={mutation.isPending}>Cancelar</Button>
    </div>}
    {removing && <Alert><AlertDescription>¿Dar de baja {source?.code}? La clave quedará disponible en consultas históricas.</AlertDescription></Alert>}
    {mutation.error && <AccessError error={mutation.error} retry={stale ? undefined : () => void submit()} />}
    {stale && <Button type="button" className="justify-self-start" variant="outline" onClick={reload}>Recargar ficha</Button>}
    {[...groups].map(([section, fields], index) => <SettingsGroup key={section} title={section}
      className={section === "Tallas" || section === "Corrida" ? "grid-cols-4 gap-1 @xl:grid-cols-10" : undefined}>
      {index === 0 && <Controller name="code" control={form.control} render={({ field, fieldState }) => <div>
        <SettingsField definition={{ key: "code", label: codeLabels[kind] ?? "Código", type: "text", maxLength: maximum }}
          value={field.value} editing={newKey && !mutation.isPending} update={field.onChange} autoFocus={newKey} />
        {fieldState.error && <p role="alert" className="mt-1 text-destructive">{fieldState.error.message}</p>}
      </div>} />}
      {fields.map((definition, fieldIndex) => <Controller key={definition.key} name={`fields.${definition.key}`}
        control={form.control} render={({ field, fieldState }) => <div className={definition.type === "textarea" ? "col-span-full" : ""}>
          <SettingsField definition={definition} value={field.value} editing={editing && !removing && !mutation.isPending}
            update={field.onChange} autoFocus={editor?.mode === "edit" && index === 0 && fieldIndex === 0} />
          {fieldState.error && <p role="alert" className="mt-1 text-destructive">{fieldState.error.message}</p>}
        </div>} />)}
    </SettingsGroup>)}
  </form>
}

