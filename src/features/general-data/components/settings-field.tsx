import { useId } from "react"
import { Checkbox } from "@/shared/ui/checkbox"
import { Input } from "@/shared/ui/input"
import { Label } from "@/shared/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select"
import { Textarea } from "@/shared/ui/textarea"
import { cn } from "@/shared/utils/cn"

export type SettingValue = string | number | boolean | null
export type FieldDefinition = {
  key: string
  label: string
  type: "text" | "number" | "date" | "datetime" | "choice" | "boolean" | "textarea"
  maxLength?: number
  min?: number
  max?: number
  step?: number
  readOnly?: boolean
  required?: boolean
  options?: Array<{ value: string | number; label: string }>
}

export function SettingsField({ definition, value, editing, update, autoFocus }: {
  definition: FieldDefinition
  value?: SettingValue
  editing: boolean
  update: (value: SettingValue) => void
  autoFocus?: boolean
}) {
  const id = useId()
  const { type, label, maxLength, min, max, step, required, options } = definition
  const readOnly = !editing || Boolean(definition.readOnly)
  if (type === "boolean") return <Label htmlFor={id} className="self-end py-1.5">
    <Checkbox id={id} checked={Boolean(value)} disabled={readOnly} onCheckedChange={update} />
    {label}
  </Label>

  const labelForChoice = options?.find(item => item.value === value)?.label
  const text = value === null || value === undefined ? "" : String(value)
  return <div className={cn("grid min-w-0 gap-1", type === "textarea" && "col-span-full")}>
    <Label htmlFor={id}>{label}</Label>
    {type === "choice" && !readOnly
      ? <Select<string | number> value={typeof value === "string" || typeof value === "number" ? value : null}
          items={options} onValueChange={update}>
          <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>{options?.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
        </Select>
      : type === "textarea"
        ? <Textarea id={id} rows={2} value={text} maxLength={maxLength} readOnly={readOnly}
            onChange={event => update(event.target.value)} />
        : <Input id={id} type={type === "datetime" ? "datetime-local" : type === "choice" ? "text" : type}
            value={type === "choice" ? (labelForChoice ?? text) : text}
            maxLength={maxLength} min={min} max={max} step={type === "number" ? (step ?? "any") : undefined}
            readOnly={readOnly} required={editing && required} autoFocus={autoFocus}
            onChange={event => {
              const current = event.target.value
              if (type === "number") update(current === "" ? null : event.target.valueAsNumber)
              else if ((type === "date" || type === "datetime") && !current) update(null)
              else update(current)
            }} />}
  </div>
}

export function SettingsGroup({ title, className, children }: {
  title: string
  className?: string
  children: React.ReactNode
}) {
  return <fieldset className="min-w-0 rounded-md border bg-card p-2.5">
    <legend className="px-1 text-xs font-semibold text-foreground">{title}</legend>
    <div className={cn("grid grid-cols-2 gap-2 @xl:grid-cols-3", className)}>{children}</div>
  </fieldset>
}

