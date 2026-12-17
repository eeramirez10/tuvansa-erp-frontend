import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useId, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { companyKey, companySectionOptions } from "@/features/general-data/company/logic"
import { saveCompanySection } from "@/features/general-data/company/services/company-service"
import { webSessionOptions } from "@/features/general-data/users/logic"
import { exchangeRateFormat } from "@/features/sales/invoicing/logic"
import { apiErrorCode, getApiErrorMessage } from "@/shared/api/api-error"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog"
import { Input } from "@/shared/ui/input"
import { Label } from "@/shared/ui/label"
import { Spinner } from "@/shared/ui/spinner"

const schema = z.object({
  rate: z.string().regex(/^\d+(?:\.\d{1,8})?$/, "Captura una paridad con hasta ocho decimales.")
    .transform(Number).pipe(z.number().positive("La paridad debe ser mayor a cero.").max(9_999_999_999)),
})

export function InvoiceExchangeRateDialog({ rate, onClose, onConfirm, onSaved }: {
  rate: number
  onClose: () => void
  onConfirm: () => void
  onSaved: () => void
}) {
  const rateId = useId()
  const queryClient = useQueryClient()
  const { data: session } = useQuery(webSessionOptions)
  const canEdit = session?.capabilities.companyActions?.currencies === true
  const [editing, setEditing] = useState(false)
  const [change, setChange] = useState<{ rate: number; revision: number; requestKey: string }>()
  const currencies = useQuery({ ...companySectionOptions("currencies"), enabled: editing && canEdit })
  const companyRate = Number(currencies.data?.values.currencyRate2 ?? rate)
  const { formState: { errors }, handleSubmit, register, reset } = useForm({
    resolver: zodResolver(schema), defaultValues: { rate: "" },
  })
  const save = useMutation({
    mutationFn: saveCompanySection,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: companyKey })
      onSaved()
    },
  })
  const stale = apiErrorCode(save.error) === "COMPANY_REVISION_CONFLICT"

  function stopEditing() {
    setChange(undefined)
    setEditing(false)
    reset()
    save.reset()
  }

  return <Dialog open onOpenChange={(open) => { if (!open && !save.isPending) onClose() }}>
    <DialogContent className="z-[1000]" overlayClassName="z-[1000]" showCloseButton={false}>
      <DialogHeader>
        <DialogTitle>Tipo de cambio</DialogTitle>
        <DialogDescription>{exchangeRateFormat.format(editing ? companyRate : rate)} MXN por USD en Empresa</DialogDescription>
      </DialogHeader>
      {!editing ? <DialogFooter>
        <Button onClick={onClose} size="sm" variant="outline">Cancelar</Button>
        {canEdit && <Button onClick={() => setEditing(true)} size="sm" variant="outline">Cambiar paridad</Button>}
        <Button onClick={onConfirm} size="sm">Confirmar tipo de cambio</Button>
      </DialogFooter> : <>
        {currencies.isFetching && <p role="status"><Spinner /> Consultando Monedas</p>}
        {currencies.isError && <p className="text-destructive" role="alert">{getApiErrorMessage(currencies.error)}</p>}
        {save.isError && <p className="text-destructive" role="alert">{getApiErrorMessage(save.error)}</p>}
        {stale ? <DialogFooter>
          <Button onClick={stopEditing} size="sm" variant="outline">Volver</Button>
          <Button onClick={onSaved} size="sm">Actualizar revisión</Button>
        </DialogFooter> : change ? <>
          <p>La paridad de Empresa cambiará a {exchangeRateFormat.format(change.rate)} MXN por USD.</p>
          <DialogFooter>
            <Button disabled={save.isPending} onClick={() => { setChange(undefined); save.reset() }}
              size="sm" variant="outline">Volver</Button>
            <Button disabled={save.isPending} onClick={() => save.mutate({
              section: "currencies", revision: change.revision, requestKey: change.requestKey, values: { currencyRate2: change.rate },
            })} size="sm">{save.isPending && <Spinner />}Confirmar y guardar</Button>
          </DialogFooter>
        </> : <form className="grid gap-2" onSubmit={handleSubmit(({ rate: nextRate }) => {
          if (!currencies.data || currencies.isFetching || currencies.isError) return
          if (nextRate === companyRate) { stopEditing(); return }
          setChange({ rate: nextRate, revision: currencies.data.revision, requestKey: crypto.randomUUID() })
        })}>
          <Label htmlFor={rateId}>Nueva paridad (MXN por USD)</Label>
          <Input id={rateId} aria-invalid={Boolean(errors.rate)} inputMode="decimal"
            placeholder={String(companyRate)} {...register("rate")} />
          {errors.rate?.message && <p className="text-destructive" role="alert">{errors.rate.message}</p>}
          <DialogFooter>
            <Button onClick={stopEditing} size="sm" type="button" variant="outline">Volver</Button>
            <Button disabled={!currencies.data || currencies.isFetching || currencies.isError} size="sm" type="submit">Revisar cambio</Button>
          </DialogFooter>
        </form>}
      </>}
    </DialogContent>
  </Dialog>
}
