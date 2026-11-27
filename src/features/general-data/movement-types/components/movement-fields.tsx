import { Controller, type UseFormReturn } from "react-hook-form"
import { Checkbox } from "@/shared/ui/checkbox"
import { Input } from "@/shared/ui/input"
import { Label } from "@/shared/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select"
import { Textarea } from "@/shared/ui/textarea"
import type { MovementForm } from "../model"

import type { Choice, SettingField } from "../fields"

export function NumberSelect({ id, value, choices, disabled, onChange }: {
  id: string
  value: number
  choices: Choice[]
  disabled?: boolean
  onChange: (value: number) => void
}) {
  const items = choices.some(item => item.value === value) ? choices : [...choices, { value, label: String(value) }]
  return <Select<number> value={value} items={items} onValueChange={next => { if (next !== null) onChange(next) }} disabled={disabled}>
    <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
    <SelectContent>{items.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
  </Select>
}

export function MovementSettingField({ setting, form, readOnly }: {
  setting: SettingField
  form: UseFormReturn<MovementForm>
  readOnly: boolean
}) {
  const { key, label } = setting
  const id = `movement-${key}`
  const name = `settings.${key}` as const
  if ("kind" in setting) {
    if (setting.kind === "check") return (
      <Label className="self-end pb-1.5">
        <Controller name={name} control={form.control} render={({ field }) => (
          <Checkbox checked={Boolean(field.value)} disabled={readOnly} onCheckedChange={field.onChange} />
        )} />
        {label}
      </Label>
    )
    if (setting.kind === "select") return <div className="grid gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Controller name={name} control={form.control} render={({ field }) => (
        <NumberSelect id={id} value={Number(field.value)} choices={setting.choices} disabled={readOnly} onChange={field.onChange} />
      )} />
    </div>
    return <div className="grid gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="number" min={setting.min} max={setting.max} step={setting.step}
        readOnly={readOnly} {...form.register(name, { valueAsNumber: true })} />
    </div>
  }
  return <div className={setting.multiline ? "col-span-2 grid gap-1" : "grid gap-1"}>
    <Label htmlFor={id}>{label}</Label>
    {setting.multiline
      ? <Textarea id={id} rows={2} maxLength={setting.max} readOnly={readOnly} {...form.register(name)} />
      : <Input id={id} maxLength={setting.max} readOnly={readOnly} {...form.register(name)} />}
  </div>
}
