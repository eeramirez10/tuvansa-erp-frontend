import { OrderProductCodeInput } from "@/features/sales/orders/components/order-product-code-input"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { useForm, useWatch } from "react-hook-form"
import type { Order } from "@/features/sales/orders/model"
import { captureCurrencyName, captureHeaderSchema, captureLineSchema, isBelowCaptureCost, captureTotals, type CaptureCustomer, type CaptureCustomerMatch, type CaptureDraftLine, type CaptureHeader, type CaptureLine, type CaptureProduct, type CaptureProductMatch } from "@/features/sales/orders/capture-model"
import { captureCustomerMatchesQuery, captureCustomerQuery, captureOptionsQuery, captureProductMatchesQuery, captureProductQuery } from "@/features/sales/orders/capture-logic"
import { orderKeys } from "@/features/sales/orders/logic"
import { companySessionKey } from "@/features/startup/multicia/logic"
import { DocumentBranchSelect } from "@/features/startup/multicia/components/document-branch-select"
import { saveCapturedOrder } from "@/features/sales/orders/services/order-capture-service"
import { getApiErrorMessage } from "@/shared/api/api-error"
import { notifications } from "@/shared/notifications/notifications"
import { Alert, AlertDescription } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { ErpDataDialog, ErpDataDialogBody } from "@/shared/ui/erp-data-dialog"
import { Input } from "@/shared/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select"
import { Spinner } from "@/shared/ui/spinner"

const inputClass = "h-5 min-w-0 rounded-none px-1 py-0 text-[10px]"
const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}` }
const captureKinds = [{ value: "quote", label: "Cotización" }, { value: "order", label: "Pedido" }] as const
const money = (value: number) => value.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const lineColumns = [
  ["Código", "11%"], ["Descripción", "32%"], ["Cantidad", "8%"],
  ["UM", "5%"], ["Precio", "8%"], ["Dto", "5%"],
  ["Importe", "9%"], ["Sucursal", "8%"], ["Pzas.", "10%"],
] as const

export function OrderCaptureDialog({ onCustomerSearch, onProductSearch, onOpenChange, onSaved }: {
  onCustomerSearch: (initialCode: string, onSelect: (match: CaptureCustomerMatch) => void) => void
  onProductSearch: (initialCode: string, warehouse: string, onSelect: (match: CaptureProductMatch) => void) => void
  onOpenChange: (open: boolean) => void
  onSaved: (order: Order) => void
}) {
  const queryClient = useQueryClient()
  const [companyId, setCompanyId] = useState(() => Number(sessionStorage.getItem(companySessionKey) ?? "1"))
  const options = useQuery(captureOptionsQuery(companyId))
  const [chosenMovement, setChosenMovement] = useState("")
  const movements = options.data?.types ?? []
  const movement = movements.find(type => type.code === chosenMovement) ?? movements[0]
  const pilot = options.data?.webSalesPilot === true
  const blockLineDiscount = options.data?.blockLineDiscount === true
  const warehouses = options.data?.warehouses.toSorted((a, b) =>
    Number(b.code === options.data?.defaultWarehouse) - Number(a.code === options.data?.defaultWarehouse))
  const period = options.data?.capturePeriod
  const dateLimits = { min: period?.start ?? undefined, max: period?.end ?? undefined }
  const closedPeriod = Boolean(period?.start && period.end && period.start > period.end)
  const [documentKind, setDocumentKind] = useState<"quote" | "order">("quote")
  const requestKey = useRef<string>(null)
  const [stage, setStage] = useState<"warehouse" | "capture" | "comments" | "continue">("warehouse")
  const [customer, setCustomer] = useState<CaptureCustomer | null>(null)
  const [product, setProduct] = useState<CaptureProduct | null>(null)
  const [lines, setLines] = useState<CaptureDraftLine[]>([])
  const [editingLineIndex, setEditingLineIndex] = useState<number | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [reviewingDiscounts, setReviewingDiscounts] = useState(false)
  const [saved, setSaved] = useState<Order | null>(null)
  const [discard, setDiscard] = useState(false)
  const lookupVersion = useRef(0)
  const saving = useRef(false)
  const form = useForm<CaptureHeader>({ resolver: zodResolver(captureHeaderSchema), defaultValues: {
    warehouse: "", typeCode: "P", customerCode: "", customerOrderNumber: "", orderedAt: localDate(), from: localDate(), dueAt: localDate(),
    department: "", initial: false, agentCode: "", termsDays: 0, store: "", observations: "",
    exchangeRate: 1, boxes: 0, branch: 0, collectionCurrency: "PESOS", orderDiscounts: [0, 0, 0, 0], commission: 0,
    noPartialDeliveries: false, transportation: "", deliveryAddress: ["", "", ""], contact: "", additionalComments: "",
  } })
  const lineForm = useForm<CaptureLine>({ resolver: zodResolver(captureLineSchema), defaultValues: { productCode: "", quantity: 0, price: 0, discount: 0 } })
  const customerOrderNumber = useWatch({ control: form.control, name: "customerOrderNumber" })
  const collectionCurrency = useWatch({ control: form.control, name: "collectionCurrency" }) ?? "PESOS"
  const orderDiscounts = useWatch({ control: form.control, name: "orderDiscounts" }) ?? [0, 0, 0, 0]
  const watchedExchangeRate = useWatch({ control: form.control, name: "exchangeRate" })
  const exchangeRate = Number.isFinite(watchedExchangeRate) && watchedExchangeRate > 0 ? watchedExchangeRate : 1
  const totals = captureTotals(lines, collectionCurrency, exchangeRate, orderDiscounts)
  const draft = useWatch({ control: lineForm.control })
  const belowCostLine = lines.find(line => isBelowCaptureCost(line.price, line.product, line.currencyId ?? line.product.currencyId, exchangeRate))
  const headerDirty = form.formState.isDirty
  const lineDirty = lineForm.formState.isDirty
  useEffect(() => {
    if (product && !loading) lineForm.setFocus("quantity")
  }, [product, loading, lineForm])
  const mutation = useMutation({ mutationFn: (input: Parameters<typeof saveCapturedOrder>[0]) => saveCapturedOrder(input, companyId), retry: false, onSuccess: async order => {
    setSaved(order); setStage("continue")
    await queryClient.invalidateQueries({ queryKey: orderKeys.all })
    await queryClient.invalidateQueries({ queryKey: ["inventories", "products"] })
    await queryClient.invalidateQueries({ queryKey: ["accounts-receivable", "clients"] })
  } })
  const close = () => {
    if (saving.current) return
    if (saved) { onSaved(saved); return }
    if (lines.length || headerDirty || lineDirty) { setDiscard(true); return }
    onOpenChange(false)
  }
  const applyCustomer = (value: CaptureCustomer) => {
    setCustomer(value); form.setValue("customerCode", value.code); form.setValue("agentCode", value.agentCode)
    form.setValue("termsDays", value.termsDays); form.setValue("store", value.store)
  }
  const loadCustomer = async (selectedCode?: string) => {
    const code = selectedCode ?? form.getValues("customerCode").trim()
    if (!code || customer?.code === code) return
    if (selectedCode) form.setValue("customerCode", code)
    const version = ++lookupVersion.current
    setCustomer(null); setLoading(true); setError("")
    try {
      const value = await queryClient.fetchQuery(captureCustomerQuery(code))
      if (version !== lookupVersion.current || form.getValues("customerCode").trim() !== code) return
      applyCustomer(value)
    } catch (e) {
      if (version !== lookupVersion.current) return
      try {
        const matches = await queryClient.fetchQuery(captureCustomerMatchesQuery({ code }))
        if (matches.length) {
          onCustomerSearch(code, match => { void loadCustomer(match.code) })
          setError("")
        }
        else setError(getApiErrorMessage(e))
      } catch { setError(getApiErrorMessage(e)) }
    }
    finally { if (version === lookupVersion.current) setLoading(false) }
  }
  const applyProduct = (value: CaptureProduct, fromSearch: boolean) => {
    setProduct(value)
    lineForm.setValue("productCode", value.code)
    lineForm.setValue("price", value.price)
    if (!fromSearch) lineForm.setValue("discount", 0)
    else if (!(lineForm.getValues("quantity") > 0)) lineForm.setValue("quantity", 1)
  }
  const loadProduct = async (selectedCode?: string, fromSearch = false) => {
    const code = selectedCode ?? lineForm.getValues("productCode").trim()
    if (!code || (!selectedCode && product?.code === code)) return
    if (selectedCode) lineForm.setValue("productCode", code)
    const version = ++lookupVersion.current
    setProduct(null); setLoading(true); setError("")
    try {
      if (!selectedCode) {
        const matches = await queryClient.fetchQuery(captureProductMatchesQuery({code}, form.getValues("warehouse"))).catch(() => [])
        if (version !== lookupVersion.current) return
        if (matches.length > 1) { openProductSearch(code); return }
      }
      const value = await queryClient.fetchQuery(captureProductQuery(code, form.getValues("warehouse"),
        form.getValues("typeCode"), form.getValues("customerCode"), companyId))
      if (version !== lookupVersion.current || lineForm.getValues("productCode").trim() !== code) return
      applyProduct(value, fromSearch)
    } catch (e) {
      if (version !== lookupVersion.current) return
      if (!selectedCode) openProductSearch(code)
      else setError(getApiErrorMessage(e))
    }
    finally { if (version === lookupVersion.current) setLoading(false) }
  }
  const openProductSearch = (code = lineForm.getValues("productCode").trim()) => {
    setError("")
    onProductSearch(code, form.getValues("warehouse"), match => { void loadProduct(match.code, true) })
  }
  const warnPriceBelowCost = () => {
    notifications.warning("Precio debajo del costo", {
      description: "No se puede vender abajo del costo",
      id: "order-price-below-cost",
    })
    lineForm.setFocus("price")
  }
  const clearLineCapture = () => {
    setEditingLineIndex(null); setProduct(null)
    lineForm.reset({ productCode: "", quantity: 0, price: 0, discount: 0 })
    requestAnimationFrame(() => lineForm.setFocus("productCode"))
  }
  const editLine = (index: number) => {
    const line = lines[index]
    if (!line) return
    setEditingLineIndex(index); setProduct(line.product); setError("")
    lineForm.reset({ productCode: line.productCode, quantity: line.quantity, price: line.price, discount: line.discount, currencyId: line.currencyId })
  }
  const removeLine = (index: number) => {
    if (editingLineIndex === index) clearLineCapture()
    else if (editingLineIndex !== null && editingLineIndex > index) setEditingLineIndex(editingLineIndex - 1)
    setLines(current => current.filter((_, lineIndex) => lineIndex !== index))
  }
  const commitLine = (value: CaptureLine, selectedProduct: CaptureProduct | null) => {
    if (blockLineDiscount) value = { ...value, discount: 0 }
    if (!selectedProduct || selectedProduct.code !== value.productCode.trim()) { setError("Carga el producto antes de agregar la partida."); return }
    if (selectedProduct.currencyId === selectedProduct.costCurrencyId && isBelowCaptureCost(value.price, selectedProduct, selectedProduct.currencyId, exchangeRate)) { warnPriceBelowCost(); return }
    if (lines.length === 0 && editingLineIndex === null) form.setValue("collectionCurrency", captureCurrencyName(selectedProduct.currencyId))
    const parsed = captureLineSchema.safeParse(value)
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Revisa la partida."); return }
    const nextLine = { ...parsed.data, currencyId: selectedProduct.currencyId, product:selectedProduct }
    setLines(current => editingLineIndex === null ? [...current, nextLine] : current.map((line, index) => index === editingLineIndex ? nextLine : line))
    setError(""); clearLineCapture()
  }
  const addLine = lineForm.handleSubmit(value => commitLine(value, product))
  const finishLineOnTab = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Tab" || event.shiftKey || !product) return
    event.preventDefault()
    void addLine()
  }
  const draftIsReady = () => {
    if (!customer || customer.code !== form.getValues("customerCode").trim()) { setError("Carga un cliente válido."); return }
    if (!lines.length) { setError("Agrega al menos una partida."); return }
    if (lineForm.getValues("productCode")) { setError("Agrega la partida pendiente antes de continuar."); return }
    setError(""); return true
  }
  const focusOrderDiscounts = form.handleSubmit(() => {
    if (!draftIsReady()) return
    setReviewingDiscounts(true)
    requestAnimationFrame(() => form.setFocus("orderDiscounts.0"))
  })
  const openComments = form.handleSubmit(() => {
    if (!draftIsReady()) return
    setReviewingDiscounts(true)
    setStage("comments")
  })
  const orderDiscountKeyDown = (index: 0 | 1 | 2 | 3) => (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return
    event.preventDefault(); event.stopPropagation()
    if (index < 3) form.setFocus(`orderDiscounts.${index + 1}` as "orderDiscounts.1" | "orderDiscounts.2" | "orderDiscounts.3")
    else void openComments()
  }
  const save = () => form.handleSubmit(async values => {
    if (saving.current) return
    if ((period?.start && values.orderedAt < period.start) || (period?.end && values.orderedAt > period.end)) {
      setError("La fecha está fuera del periodo de captura.")
      return
    }
    if (blockLineDiscount && lines.some(line => line.discount !== 0)) {
      setError("El comportamiento 5 bloquea los descuentos por partida. Actualiza las partidas con descuento.")
      return
    }
    const invalid = lines.find(line => isBelowCaptureCost(line.price, line.product, line.currencyId ?? line.product.currencyId, values.exchangeRate))
    if (invalid) {
      notifications.warning("Precio debajo del costo", { description: `${invalid.productCode}: no se puede vender abajo del costo`, id: "order-price-below-cost" })
      setError(`El precio de ${invalid.productCode} está abajo del costo en su moneda.`)
      return
    }
    saving.current = true; setError("")
    if (pilot) requestKey.current ??= crypto.randomUUID()
    try { await mutation.mutateAsync({ ...values, documentKind: pilot ? documentKind : "quote", ...(requestKey.current && { requestKey: requestKey.current }), lines: lines.map(({productCode, quantity, price, discount, currencyId, product}) => ({productCode, quantity, price, discount, currencyId: currencyId ?? product.currencyId})) }) }
    catch (e) { setError(getApiErrorMessage(e)); void options.refetch() }
    finally { saving.current = false }
  })()
  const errors = [...Object.values(form.formState.errors), ...Object.values(lineForm.formState.errors)].flatMap(e => e.message ? [e.message] : [])
  const headerField = "grid min-w-0 gap-0.5 @min-[53rem]/dialog:contents"
  const headerLabel = "@min-[53rem]/dialog:text-right"
  return <ErpDataDialog defaultHeight={567} defaultWidth={1025} fillHeight title={stage === "comments" ? "Comentarios del pedido" : "Captura de pedido"} description="Alta de pedido" tone="sales" onOpenChange={open => { if (!open) close() }}>
    <ErpDataDialogBody className="flex min-h-0 flex-1 flex-col overflow-auto">
      <div className="flex min-h-max flex-1 flex-col gap-1 text-[10px] @min-[53rem]/dialog:min-h-0">
        {(error || errors.length > 0 || options.isError) && <Alert variant="destructive"><AlertDescription>{error || errors.join(" · ") || getApiErrorMessage(options.error)}</AlertDescription>{options.isError && <Button size="sm" onClick={() => void options.refetch()}>Reintentar</Button>}</Alert>}
        {discard ? <div className="grid gap-2"><p>¿Descartar la captura sin guardar?</p><div className="flex gap-2"><Button size="sm" onClick={() => onOpenChange(false)}>Sí, descartar</Button><Button size="sm" variant="outline" onClick={() => setDiscard(false)}>Continuar captura</Button></div></div> : stage === "warehouse" ? <>
          <h3 className="font-semibold">Almacén</h3>
          <DocumentBranchSelect value={companyId} onChange={value => { setCompanyId(value); setChosenMovement("") }} />
          {movements.length > 1 && <Select value={movement?.code ?? null}
            items={movements.map(type => ({ value: type.code, label: `${type.code} · ${type.description}` }))}
            onValueChange={value => { if (value) setChosenMovement(value) }}>
            <SelectTrigger aria-label="Tipo de pedido"><SelectValue /></SelectTrigger>
            <SelectContent>{movements.map(type => <SelectItem key={type.code} value={type.code}>
              {type.code} · {type.description}
            </SelectItem>)}</SelectContent>
          </Select>}
          {closedPeriod && <p role="alert">Tu periodo de captura no coincide con el de la compañía.</p>}
          {options.isPending ? <Spinner /> : <div className="max-h-72 overflow-auto border"><table className="w-full text-left"><thead><tr><th>Almacén</th><th>Descripción</th></tr></thead><tbody>{warehouses?.map(w => <tr key={w.code} className="border-t hover:bg-muted"><td colSpan={2}><button className="grid w-full grid-cols-[5rem_1fr] p-2 text-left" disabled={!movement || options.isFetching || options.isError || closedPeriod} onClick={() => {
            if (!movement) return
            const date = options.data?.defaultDate ?? localDate()
            form.reset({ ...form.getValues(), orderedAt: date, from: date, dueAt: date, typeCode: movement.code, warehouse: w.code })
            setStage("capture")
          }}><span>{w.code}</span><span>{w.description}</span></button></td></tr>)}</tbody></table>{options.data?.warehouses.length === 0 && <p className="p-2">No hay almacenes disponibles.</p>}</div>}
          <Button size="sm" variant="outline" onClick={close}>Cancelar</Button>
        </> : stage === "continue" ? <>
          <p className="font-semibold">{saved?.number} guardado · {saved?.documentKind === "order" ? "Pedido" : "Cotización"} · {money(saved?.totals.total ?? 0)} {saved?.currencyId === 1 ? "DOLARES" : "PESOS"}</p>
          <p>¿Continuo?</p><div className="flex gap-2"><Button size="sm" onClick={() => {
            requestKey.current = null; setDocumentKind("quote"); setSaved(null); setCustomer(null); setProduct(null); setLines([]); setReviewingDiscounts(false); form.reset(); lineForm.reset(); setStage("warehouse"); mutation.reset()
          }}>Sí</Button><Button size="sm" variant="outline" onClick={() => { if (saved) onSaved(saved) }}>No</Button></div>
        </> : <>
          <fieldset disabled={mutation.isPending || loading} className="flex min-h-0 min-w-0 flex-1 flex-col gap-1">
            {stage === "capture" ? <>
              {pilot ? (
                <Select items={captureKinds} value={documentKind} onValueChange={kind => { if (kind) setDocumentKind(kind) }}>
                  <SelectTrigger aria-label="Documento" className="ml-2 h-6 w-28 text-[10px]"><SelectValue /></SelectTrigger>
                  <SelectContent>{captureKinds.map(kind => <SelectItem key={kind.value} value={kind.value}>{kind.label}</SelectItem>)}</SelectContent>
                </Select>
              ) : <strong className="ml-2 w-[6.5rem] bg-module-sales py-1 text-center text-[11px] text-white">Pedido</strong>}
              <div className="grid min-w-0 grid-cols-2 items-end gap-x-1 gap-y-1 @min-[53rem]/dialog:-mt-3 @min-[53rem]/dialog:mr-2 @min-[53rem]/dialog:ml-[7.25rem] @min-[53rem]/dialog:grid-cols-[4rem_3.5rem_minmax(0,18rem)_4.4375rem_6.5rem_4.3125rem_5.3125rem_6.625rem] @min-[53rem]/dialog:items-center @min-[53rem]/dialog:gap-y-0.5">
                <label className={headerField}><span className={headerLabel}>Tipo</span><Input aria-label="Tipo" className={inputClass} value={movement?.code ?? ""} readOnly /></label>
                <Input aria-label="Descripción" className={inputClass} value={movement?.description ?? ""} readOnly />
                <label className={headerField}><span className={headerLabel}>Número</span><Input aria-label="Número" className={inputClass} value={movement?.nextNumber ?? ""} readOnly title="Folio orientativo. El número definitivo se asigna al guardar." /></label>
                <label className={headerField}><span className={headerLabel}>Fecha</span><Input aria-label="Fecha" className={inputClass} type="date" {...dateLimits} {...form.register("orderedAt")} /></label>
                <label className="flex items-center justify-center gap-1"><input type="checkbox" {...form.register("initial")} />Inicial</label>

                <label className={headerField}><span className={headerLabel}>Cliente</span><Input aria-label="Cliente" className={inputClass} maxLength={6} {...form.register("customerCode", { onChange: () => { setCustomer(null); setProduct(null) } })} onBlur={e => { void form.register("customerCode").onBlur(e); void loadCustomer() }} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); void loadCustomer() } }} disabled={lines.length > 0} /></label>
                <Input aria-label="Nombre" className={`${inputClass} col-span-full @min-[53rem]/dialog:col-span-1`} value={customer?.name ?? ""} readOnly />
                <label className={headerField}><span className={headerLabel}>Desde</span><Input aria-label="Desde" className={inputClass} type="date" {...form.register("from")} /></label>
                <label className={headerField}><span className={headerLabel}>Vence</span><Input aria-label="Vence" className={inputClass} type="date" {...form.register("dueAt")} /></label>
                <span className="hidden text-center @min-[53rem]/dialog:block">Puntos Cli</span>

                <label className={headerField}><span className={headerLabel}>Agente</span><select aria-label="Agente" className="h-5 min-w-0 rounded-none border bg-background px-0.5 text-[10px]" {...form.register("agentCode")} title={customer?.agentName}><option value="">—</option>{options.data?.agents.map(agent => <option key={agent.code} value={agent.code}>{agent.displayCode} — {agent.name}</option>)}</select></label>
                <div className="flex items-center gap-1"><Input aria-label="Porcentaje del agente" className={`${inputClass} w-12 text-right`} value="0.00" readOnly /><span>%</span></div>
                <label className={headerField}><span className={headerLabel}>Pedido del cliente</span><Input aria-label="Pedido del cliente" className={inputClass} maxLength={30} {...form.register("customerOrderNumber")} /></label>
                <label className={headerField}><span className={headerLabel}>Depto</span><Input aria-label="Depto" className={inputClass} {...form.register("department")} /></label>
                <label className={headerField}><span className="@min-[53rem]/dialog:hidden">Puntos Cli</span><Input aria-label="Puntos Cli" className={`${inputClass} text-right`} value="0.00" readOnly /></label>
              </div>
              <fieldset disabled={!customer} className="grid min-w-0 gap-1 pt-4 @min-[53rem]/dialog:mr-5 @min-[53rem]/dialog:ml-[7.9375rem]">
                <div className="overflow-x-auto border border-input bg-background"><table className="w-full min-w-[810px] table-fixed border-collapse"><colgroup>{lineColumns.map(([label,width]) => <col key={label} style={{ width }} />)}</colgroup><thead className="bg-muted"><tr>{lineColumns.map(([label]) => <th className="h-6 border-r border-input px-1 font-normal last:border-r-0" key={label}>{label}</th>)}</tr></thead><tbody><tr>
                  <td><OrderProductCodeInput aria-label="Código o IEAN del producto" className={inputClass} title="Código o IEAN" ref={element => lineForm.register("productCode").ref(element)} value={draft.productCode ?? ""} warehouse={form.getValues("warehouse")} resolved={Boolean(product)} onChangeCode={code => { lookupVersion.current += 1; setLoading(false); setProduct(null); lineForm.setValue("productCode", code, {shouldDirty:true}) }} onResolve={code => { void loadProduct(code) }} onSearch={() => openProductSearch()} /></td>
                  <td><Input aria-label="Descripción del producto" className={inputClass} value={product?.description ?? ""} readOnly tabIndex={-1} /></td>
                  <td><Input aria-label="Cantidad" className={inputClass} type="number" step="0.001" {...lineForm.register("quantity", { valueAsNumber: true })} /></td>
                  <td><Input aria-label="UM" className={inputClass} value={product?.unit ?? ""} readOnly tabIndex={-1} /></td>
                  <td><Input aria-label="Precio" className={inputClass} title={product ? `Precio en ${captureCurrencyName(product.currencyId)}` : ""} type="number" step="0.00001" onKeyDown={blockLineDiscount ? finishLineOnTab : undefined} {...lineForm.register("price", { valueAsNumber: true, onBlur: () => { if (product && product.currencyId === product.costCurrencyId && isBelowCaptureCost(lineForm.getValues("price"), product, product.currencyId, exchangeRate)) warnPriceBelowCost() } })} /></td>
                  <td><Input aria-label="Dto" className={inputClass} type="number" step="0.01" disabled={blockLineDiscount} title={blockLineDiscount ? "Bloqueado por el comportamiento 5" : undefined} {...lineForm.register("discount", { valueAsNumber: true })} onKeyDown={finishLineOnTab} /></td>
                  <td><Input aria-label="Importe" className={inputClass} readOnly tabIndex={-1} value={money((draft.quantity || 0) * (draft.price || 0) * (1 - (blockLineDiscount ? 0 : draft.discount || 0)/100))} /></td>
                  <td><Input aria-label="Sucursal de la partida" className={inputClass} value="0" readOnly tabIndex={-1} title="Asignación de sucursal pendiente de captura" /></td>
                  <td><Input aria-label="Pzas." className={inputClass} value="" readOnly tabIndex={-1} onKeyDown={finishLineOnTab} /></td>
                </tr></tbody></table></div>
                <div className="flex flex-wrap items-center justify-end gap-2"><span>Disp</span><Input aria-label="Disponible" className={`${inputClass} w-16 text-right`} value={money(product?.available ?? 0)} readOnly tabIndex={-1} /><Input aria-label="Asignado" className={`${inputClass} w-16 text-right`} value={money(product?.assigned ?? 0)} readOnly tabIndex={-1} /><Button className="h-5 rounded-none px-2 text-[9px]" variant="outline" disabled={!product} onClick={() => void addLine()}>{editingLineIndex === null ? "Agregar partida" : "Actualizar partida"}</Button></div>
              </fieldset>
              <div className="min-h-20 min-w-0 flex-1 overflow-auto border border-input bg-background @min-[53rem]/dialog:mr-1.5 @min-[53rem]/dialog:ml-[7.8125rem] @min-[53rem]/dialog:min-h-0"><table className="w-full min-w-[810px] table-fixed border-collapse"><colgroup>{lineColumns.map(([label,width]) => <col key={label} style={{ width }} />)}</colgroup><thead><tr className="h-5 bg-muted">{lineColumns.map(([label],i) => <th className="border-r border-input px-1 text-right font-normal last:border-r-0" key={label}>{i === 2 ? totals.quantity.toFixed(3) : i === 4 ? totals.subtotal.toFixed(5) : i === 5 ? totals.discount.toFixed(2) : i === 6 ? totals.total.toFixed(2) : ""}</th>)}</tr></thead><tbody>{lines.map((line,index) => <tr aria-selected={editingLineIndex === index} className={`h-5 cursor-pointer border-t border-input ${editingLineIndex === index ? "bg-module-sales/15" : "hover:bg-muted/60"}`} key={index} tabIndex={0} title="Seleccionar partida para editar" onClick={() => editLine(index)} onKeyDown={event => { if (event.key === "Enter") editLine(index) }}><td className="px-1">{line.productCode}</td><td className="truncate px-1" title={line.product.description}>{line.product.description}</td><td className="px-1 text-right">{line.quantity.toFixed(3)}</td><td className="px-1 text-center">{line.product.unit}</td><td className="px-1 text-right" title={captureCurrencyName(line.currencyId ?? line.product.currencyId)}>{line.price.toFixed(5)}</td><td className="px-1 text-right">{line.discount.toFixed(2)}</td><td className="px-1 text-right" title={captureCurrencyName(line.currencyId ?? line.product.currencyId)}>{money(line.quantity*line.price*(1-line.discount/100))}</td><td className="px-1 text-right">0</td><td className="px-1 text-right"><Button className="h-4 w-4 rounded-none p-0 text-[9px]" variant="ghost" aria-label={`Quitar partida ${index+1}`} onClick={event => { event.stopPropagation(); removeLine(index) }}>×</Button></td></tr>)}</tbody></table></div>
              <div className="grid min-w-0 gap-2 pt-4 @min-[53rem]/dialog:grid-cols-[5rem_minmax(0,1fr)] @min-[53rem]/dialog:gap-7 @min-[53rem]/dialog:pb-8 @min-[53rem]/dialog:pl-2">
                <div className="flex flex-col gap-1">
                  <Button
                    className="h-8 justify-start rounded-none"
                    disabled={!customer || lines.length === 0}
                    onClick={() => void (reviewingDiscounts ? openComments() : focusOrderDiscounts())}
                  >✓ {reviewingDiscounts ? "Continuar" : "OK"}</Button>
                  <Button className="h-8 justify-start rounded-none" variant="outline" onClick={close}>×&nbsp;&nbsp; Cancelar</Button>
                </div>
                <div className="grid min-w-0 gap-1 @min-[53rem]/dialog:grid-cols-[8rem_minmax(0,1fr)] @min-[53rem]/dialog:gap-x-5">
                  <div className="grid grid-cols-[4.5rem_1fr] items-center gap-x-1 gap-y-0.5"><span className="text-right">Tot Cant.</span><Input aria-label="Tot Cant." className={`${inputClass} text-right`} value={totals.quantity.toFixed(3)} readOnly /><span className="text-right">Volumen</span><Input aria-label="Volumen" className={`${inputClass} text-right`} value={money(totals.volume)} readOnly /><span className="text-right">Peso</span><Input aria-label="Peso" className={`${inputClass} text-right`} value={money(totals.weight)} readOnly /></div>
                  <div className="grid content-end gap-0.5">
                    <div className="grid min-w-0 items-end gap-2 @min-[37rem]/dialog:grid-cols-[12rem_4.5rem_12rem]"><label className="grid gap-0.5 text-center">Descuentos<div className="grid grid-cols-4">{([0,1,2,3] as const).map(index => <Input aria-label={`Descto ${index + 1}`} className={`${inputClass} text-right`} key={index} min="0" max="100" step="0.01" type="number" {...form.register(`orderDiscounts.${index}`, { setValueAs: value => value === "" || Number.isNaN(Number(value)) ? 0 : Number(value) })} onKeyDown={orderDiscountKeyDown(index)} />)}</div></label><label>Flete<Input aria-label="Flete" className={`${inputClass} text-right`} value="0.00" readOnly /></label><label>Seguros<div className="grid grid-cols-2 gap-1"><Input aria-label="Seguros" className={`${inputClass} text-right`} value="0.00" readOnly /><Input aria-label="Total seguros" className={`${inputClass} text-right`} value="0.00" readOnly /></div></label></div>
                    <div className="grid grid-cols-2 gap-1 @min-[37rem]/dialog:grid-cols-7">{[["Subtotal",money(totals.subtotal)],["Descuento",money(totals.discount)],["IEPS","0.00"],["% IVA",(product?.taxPercentage ?? movement?.taxPercentage ?? 16).toFixed(2)],["IVA",money(totals.tax)],["Gran Total",money(totals.total)],["A cuenta","0.00"]].map(([label,value]) => <label className="text-right" key={label}>{label}<Input aria-label={label} className={`${inputClass} text-right`} readOnly value={value} /></label>)}</div>
                  </div>
                </div>
              </div>
            </> : <>
              <div className="grid grid-cols-2 gap-1 @min-[32rem]/dialog:grid-cols-4">
                <label className="col-span-full @min-[32rem]/dialog:col-span-3">Pedido cliente<Input className={inputClass} {...form.register("customerOrderNumber")} maxLength={30} /></label><label className="flex items-center gap-1"><input type="checkbox" {...form.register("initial")} />Inicial</label>
                {([["orderedAt","Fecha"],["from","Desde"],["dueAt","Hasta"]] as const).map(([name,label]) => <label key={name}>{label}<Input className={inputClass} type="date" {...(name === "orderedAt" && dateLimits)} {...form.register(name)} /></label>)}<label>Importe asignado<Input className={inputClass} value="0.00" readOnly /></label>
                {([0,1,2,3] as const).map(index => <label key={index}>Descto {index + 1}<Input className={inputClass} value={orderDiscounts[index].toFixed(2)} readOnly /></label>)}
                <label>T.C.<Input className={inputClass} type="number" step="0.0001" {...form.register("exchangeRate", { valueAsNumber: true })} /></label>
                <label>Depto<Input className={inputClass} {...form.register("department")} /></label><label>Cajas<Input className={inputClass} type="number" {...form.register("boxes", { valueAsNumber: true })} /></label><label>Volumen<Input className={inputClass} value={money(totals.volume)} readOnly /></label><label>Peso<Input className={inputClass} value={money(totals.weight)} readOnly /></label><label>Sucursal<Input className={inputClass} type="number" {...form.register("branch", { valueAsNumber: true })} /></label><label>Moneda de cobro<select className="h-5 min-w-0 rounded-none border bg-background px-1 text-[10px]" {...form.register("collectionCurrency")}><option value="PESOS">PESOS</option><option value="DOLARES">DOLARES</option></select></label>
                <label>Plazo<Input className={inputClass} type="number" {...form.register("termsDays", { valueAsNumber: true })} /></label><label>Comisión<Input className={inputClass} type="number" step="0.01" {...form.register("commission", { valueAsNumber: true })} /></label><label className="col-span-2 flex items-center gap-1"><input type="checkbox" {...form.register("noPartialDeliveries")} />No acepta entregas parciales</label>
                <label>Tda Vende<Input className={inputClass} {...form.register("store")} maxLength={4} /></label><label>Almacén<Input className={inputClass} value={form.getValues("warehouse")} readOnly /></label><label className="col-span-2">Transporte<Input className={inputClass} maxLength={100} {...form.register("transportation")} /></label>
              </div>
              <fieldset className="grid gap-1">
                <legend>Comentarios:</legend>
                <label>Pedido Cliente
                  <Input
                    className={inputClass}
                    value={customerOrderNumber}
                    maxLength={30}
                    onChange={event => form.setValue("customerOrderNumber", event.target.value, { shouldDirty: true })}
                  />
                </label>
                {([0,1,2] as const).map(index => <label key={index}>{index === 0 ? "Entregar en" : `Entregar en ${index + 1}`}<Input className={inputClass} maxLength={100} {...form.register(`deliveryAddress.${index}`)} /></label>)}
                <label>Contacto<Input className={inputClass} maxLength={100} {...form.register("contact")} /></label><label>Obs.<Input className={inputClass} maxLength={21} {...form.register("observations")} /></label><textarea className="h-16 resize-none border bg-background p-1" maxLength={2000} aria-label="Comentarios adicionales" {...form.register("additionalComments")} />
              </fieldset>
              {belowCostLine && <Alert variant="destructive"><AlertDescription>El precio de {belowCostLine.productCode} está abajo del costo convertido con T.C. {exchangeRate}.</AlertDescription></Alert>}
              <div className="grid grid-cols-2 gap-1 @min-[32rem]/dialog:grid-cols-4 border-t pt-1"><label>Subtotal<Input className={`${inputClass} text-right`} readOnly value={money(totals.subtotal)} /></label><label>Descuento<Input className={`${inputClass} text-right`} readOnly value={money(totals.discount)} /></label><label>IVA<Input className={`${inputClass} text-right`} readOnly value={money(totals.tax)} /></label><label>Gran Total ({collectionCurrency})<Input className={`${inputClass} text-right`} readOnly value={money(totals.total)} /></label></div>
              <div className="flex flex-wrap justify-between gap-1"><span>Total {money(totals.total)} {collectionCurrency}</span><span>{pilot && documentKind === "order" ? "Se guardará como Pedido." : "Se guardará como Cotización. Cotiz la convierte en Pedido."}</span></div>
              <div className="flex gap-2"><Button size="sm" onClick={() => void save()}>{mutation.isPending && <Spinner />}OK</Button><Button size="sm" variant="outline" onClick={() => setStage("capture")}>Cancelar</Button></div>
            </>}
          </fieldset>
          {loading && <div role="status" className="flex items-center gap-1"><Spinner />Cargando datos…</div>}
        </>}
      </div>
    </ErpDataDialogBody>
  </ErpDataDialog>
}
