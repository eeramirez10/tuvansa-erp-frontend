import { queryOptions } from "@tanstack/react-query"

import { paths } from "@/app/router/paths"
import { getCompanies, getCompanyContext } from "@/features/startup/multicia/services/companies-api"
import type { CompanyContext } from "./model"

export { companySessionKey } from "@/shared/api/company-storage"

const branchModulePaths = [
  paths.salesOrders, paths.salesInvoices, paths.purchaseOrders, paths.purchaseReceptions,
  paths.accountsReceivableClients, paths.accountsPayableSuppliers, paths.inventoryProducts,
  paths.bankAccounts, paths.accountingPolicies,
]

export function companyModulePath(pathname: string) {
  const path = pathname.toLowerCase()
  return branchModulePaths.find(root => path === root || path.startsWith(root + "/"))
}

export function isReadOnlyCompany(context: CompanyContext) {
  return context.readOnly ?? context.company.readOnly ?? context.warehouseCode !== "01"
}

export const companiesQueryOptions = queryOptions({
  queryKey: ["companies"],
  queryFn: ({ signal }) => getCompanies(signal),
})

export const companyContextQueryOptions = (id: number) => queryOptions({
  queryKey: ["companies", id, "context"],
  queryFn: ({ signal }) => getCompanyContext(id, signal),
  staleTime: 30_000,
  retry: false,
})

export function startupPathFor(url: URL) {
  const destination = url.pathname + url.search + url.hash
  if (destination === paths.home || destination === paths.inventoryProducts) return paths.startup
  const params = new URLSearchParams({ volver: destination })
  return `${paths.startup}?${params}`
}

export function getStartupDestination(value: string | null, origin: string) {
  if (!value?.startsWith("/") || value.startsWith("//")) return paths.inventoryProducts

  const url = new URL(value, origin)
  if (url.origin !== origin || url.pathname.startsWith("//")) return paths.inventoryProducts

  const pathname = url.pathname.replace(/\/+$/, "").toLowerCase() || "/"
  if ([paths.home, paths.startup, paths.signIn, paths.activateAccount].some(path => path === pathname)) {
    return paths.inventoryProducts
  }

  return url.pathname + url.search + url.hash
}
