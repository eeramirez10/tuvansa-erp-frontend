import type { QueryClient } from "@tanstack/react-query"
import { accountingPolicyKeys } from "@/features/accounting/policies/logic"
import { supplierKeys } from "@/features/accounts-payable/suppliers/logic"
import { clientKeys } from "@/features/accounts-receivable/clients/logic"
import { movementKeys } from "@/features/inventories/movements/logic"
import { productKeys } from "@/features/inventories/products/logic"
import { purchaseOrderKeys } from "@/features/purchasing/purchase-orders/logic"
import { purchaseReceptionKeys } from "@/features/purchasing/purchase-receptions/logic"
import { invoiceKeys } from "@/features/sales/invoicing/logic"
import { orderKeys } from "@/features/sales/orders/logic"
import { bankAccountKeys } from "@/features/treasury/banking/logic"
import type { CatalogKind } from "./model"

const familyReports = [["inventories", "reports", "by-family"], ["sales", "reports", "by-family"]] as const
const consumers: Partial<Record<CatalogKind, readonly (readonly unknown[])[]>> = {
  units: [productKeys.all, [...orderKeys.all, "capture", "product"], purchaseOrderKeys.all, purchaseReceptionKeys.all, ...familyReports],
  parameters: [
    orderKeys.all, invoiceKeys.all, purchaseOrderKeys.all, purchaseReceptionKeys.all,
    supplierKeys.all, clientKeys.all, accountingPolicyKeys.all, bankAccountKeys.all,
  ],
  families: [productKeys.all, [...orderKeys.all, "capture", "product-families"], ...familyReports],
  warehouses: [
    movementKeys.capture(), orderKeys.all, invoiceKeys.all, purchaseOrderKeys.all, purchaseReceptionKeys.all, ...familyReports,
  ],
  tariffs: [productKeys.all],
  "cost-centers": [accountingPolicyKeys.all, purchaseReceptionKeys.all],
}

export function invalidateCatalogConsumers(cache: QueryClient, kind: CatalogKind) {
  return Promise.all((consumers[kind] ?? []).map(queryKey => cache.invalidateQueries({ queryKey })))
}

