import { useQuery } from "@tanstack/react-query"
import { useId } from "react"
import { companiesQueryOptions } from "../logic"
import { Label } from "@/shared/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select"
import { getApiErrorMessage } from "@/shared/api/api-error"

export function DocumentBranchSelect({ value, onChange }: { value: number; onChange: (id: number) => void }) {
  const id = useId()
  const companies = useQuery(companiesQueryOptions)
  const items = (companies.data ?? []).filter(company => !company.readOnly)
    .map(company => ({ value: company.id, label: company.alias }))
  return <div className="grid gap-1">
    <Label htmlFor={id}>Multicía del documento</Label>
    <Select<number> items={items} value={value} disabled={!companies.data}
      onValueChange={next => { if (next !== null) onChange(next) }}>
      <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
      <SelectContent>{items.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
    </Select>
    {companies.isError && <p role="alert" className="text-destructive">{getApiErrorMessage(companies.error)}</p>}
  </div>
}
