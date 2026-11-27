import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { useRef } from "react"
import { Controller, useForm } from "react-hook-form"
import { Alert, AlertDescription } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/input"
import { Label } from "@/shared/ui/label"
import { AccessError } from "@/features/general-data/users/components/directory-controls"
import { apiErrorCode } from "@/shared/api/api-error"
import { companyName, movementFormSchema, movementModules, newMovementCode, type MovementDetail, type MovementEditor, type MovementForm, type MovementRecord } from "../model"
import { saveMovementType } from "../services/movement-types-service"
import { defaultSettings, settingSections } from "../fields"
import { MovementSettingField, NumberSelect } from "./movement-fields"

export function MovementTypeForm({ record, editor, onCancel, onSaved, onReload }: {
  record?: MovementDetail
  editor?: MovementEditor
  onCancel: () => void
  onSaved: (record: MovementRecord) => void
  onReload: () => void
}) {
  const mode = editor?.mode ?? "view"
  const source = editor ? ("source" in editor ? editor.source : undefined) : record
  const initial = source?.settings ?? defaultSettings
  const form = useForm<MovementForm>({
    resolver: zodResolver(movementFormSchema),
    defaultValues: { code: mode === "view" || mode === "edit" ? source?.code ?? "" : "",
      module: source?.module ?? 0, settings: initial },
  })
  const request = useRef<{ payload: string; key: string } | null>(null)
  const save = useMutation({ mutationFn: saveMovementType, onSuccess: onSaved })
  const readOnly = mode === "view"
  const lockCode = readOnly || mode === "edit"
  const stale = apiErrorCode(save.error) === "MOVEMENT_REVISION_CONFLICT"

  const submit = (values: MovementForm) => {
    if (!editor || save.isPending) return
    const key = newMovementCode.safeParse(values.code)
    if (editor.mode !== "edit" && !key.success) {
      form.setError("code", { message: key.error.issues[0]?.message }, { shouldFocus: true })
      return
    }
    const settings = Object.fromEntries(Object.entries(values.settings).filter(([field, value]) => value !== initial[field]))
    if (editor.mode === "create") settings.description = String(values.settings.description).trim()
    if (editor.mode !== "edit" && !String(values.settings.description).trim()) {
      form.setError("settings.description", { message: "Captura la descripción." }, { shouldFocus: true })
      return
    }
    const code = key.data ?? ""
    const payload = JSON.stringify([code, values.module, settings])
    if (request.current?.payload !== payload) request.current = { payload, key: crypto.randomUUID() }
    const requestKey = request.current.key
    if (editor.mode === "create") {
      save.mutate({ mode: "create", requestKey, code, module: values.module, settings })
      return
    }
    const base = { requestKey, id: editor.source.id, revision: editor.source.revision, settings }
    save.mutate(editor.mode === "edit" ? { ...base, mode: "edit" } : { ...base, mode: "duplicate", code })
  }

  return (
    <form className="grid min-w-0 gap-3" onSubmit={event => { void form.handleSubmit(submit)(event) }} onKeyDown={event => {
      if (!readOnly && !save.isPending && event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault()
        onCancel()
      }
    }}>
      <fieldset disabled={save.isPending} className="grid min-w-0 gap-3">
        <div className="grid gap-2 sm:grid-cols-4">
          <div className="grid gap-1">
            <Label htmlFor="movement-code">Clave</Label>
            <Input id="movement-code" maxLength={2} readOnly={lockCode} autoFocus={!lockCode}
              aria-invalid={Boolean(form.formState.errors.code)} {...form.register("code")} />
            {form.formState.errors.code && <p className="text-xs text-destructive">{form.formState.errors.code.message}</p>}
          </div>
          <div className="grid gap-1 sm:col-span-3">
            <Label htmlFor="movement-description">Descripción</Label>
            <Input id="movement-description" maxLength={30} readOnly={readOnly} autoFocus={mode === "edit"}
              aria-invalid={Boolean(form.formState.errors.settings?.description)} {...form.register("settings.description")} />
            {form.formState.errors.settings?.description && <p className="text-xs text-destructive">{form.formState.errors.settings.description.message}</p>}
          </div>
          <div className="grid gap-1 sm:col-span-2">
            <Label htmlFor="movement-module">Módulo</Label>
            <Controller name="module" control={form.control} render={({ field }) => (
              <NumberSelect id="movement-module" value={field.value} choices={movementModules}
                disabled={mode !== "create" || save.isPending} onChange={field.onChange} />
            )} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="movement-company">Compañía</Label>
            <Input id="movement-company" value={companyName(mode === "edit" || readOnly ? source?.company ?? 1 : 1)} readOnly />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="movement-last-folio">Último folio</Label>
            <Input id="movement-last-folio" value={mode === "edit" || readOnly ? source?.lastFolio ?? 0 : 0} readOnly />
          </div>
        </div>
        {settingSections.map(({ title, fields }) => (
          <fieldset key={title} className="min-w-0 rounded-md border px-2 py-2">
            <legend className="px-1 text-xs font-medium">{title}</legend>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {fields.map(setting => <MovementSettingField key={setting.key} setting={setting} form={form} readOnly={readOnly} />)}
            </div>
          </fieldset>
        ))}
      </fieldset>
      {save.error && <AccessError error={save.error} />}
      {Object.entries(form.formState.errors.settings ?? {}).some(([key]) => key !== "description") &&
        <Alert variant="destructive"><AlertDescription>Revisa los números de la ficha.</AlertDescription></Alert>}
      {!readOnly && <div className="sticky bottom-0 flex justify-end gap-2 border-t bg-card py-2">
        {stale && <Button type="button" variant="outline" onClick={onReload}>Recargar ficha</Button>}
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onCancel}>Cancelar</Button>
        <Button type="submit" disabled={save.isPending || stale}>{save.isPending ? "Guardando…" : "OK"}</Button>
      </div>}
    </form>
  )
}
