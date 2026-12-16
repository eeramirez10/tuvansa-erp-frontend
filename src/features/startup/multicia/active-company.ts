import { createContext, useContext } from "react"
import { isReadOnlyCompany } from "./logic"
import type { CompanyContext } from "./model"

export const ActiveCompany = createContext<CompanyContext | null>(null)

export function useReadOnlyCompany() {
  const company = useContext(ActiveCompany)
  return company !== null && isReadOnlyCompany(company)
}
