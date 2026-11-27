import type {
  PurchaseOrderSupplierChangeMode,
  PurchaseOrderSupplierChangeState,
  PurchaseOrderSupplierSearch,
  PurchaseOrder,
  PurchaseOrderAuthorization,
  PurchaseOrderAuthorizationDirection,
  PurchaseOrderAuthorizationLevel,
  PurchaseOrderClassificationPanel,
  PurchaseOrderClassificationUpdate,
  PurchaseOrderConfirmation,
  PurchaseOrderConfirmationMode,
  PurchaseOrderConversion,
  PurchaseOrderConversionTarget,
  PurchaseOrderCreateDefaults,
  PurchaseOrderCreateInput,
  PurchaseOrderCreateSupplier,
  PurchaseOrderEdit,
  PurchaseOrderEditor,
  PurchaseOrderEditProduct,
  PurchaseOrderPanel,
  PurchaseOrderPanelKey,
  PurchaseOrderRemoval,
  PurchaseOrderRemovalResult,
  PurchaseOrderRemoveInput,
  PurchaseOrderSearchResponse,
} from "@/features/purchasing/purchase-orders/model"
import { apiClient } from "@/shared/api/api-client"

type ItemResponse<T> = { data: T }

export type PurchaseOrderSearchCriteria = {
  q?: string
  orderNumber?: string
  supplierOrderNumber?: string
  supplierCode?: string
  orderedAt?: string
  dueAt?: string
  agent?: string
  documentType?: number
  page?: number
  pageSize?: number
}

const panelPaths: Record<PurchaseOrderPanelKey, string> = {
  receipts: "actions/auxiliar",
  classifications: "actions/classifications",
  comments: "actions/comments",
  ct: "actions/ct",
  pieces: "actions/pieces",
}

export async function searchPurchaseOrders(criteria: PurchaseOrderSearchCriteria, signal?: AbortSignal) {
  const response = await apiClient.get<PurchaseOrderSearchResponse>("/purchasing/purchase-orders", { params: criteria, signal })
  return response.data
}

export async function getPurchaseOrder(id: number, signal?: AbortSignal) {
  const response = await apiClient.get<ItemResponse<PurchaseOrder>>(`/purchasing/purchase-orders/${id}`, { signal })
  return response.data.data
}

export async function getAdjacentPurchaseOrder(id: number, direction: "previous" | "next") {
  const response = await apiClient.get<ItemResponse<PurchaseOrder | null>>(`/purchasing/purchase-orders/${id}/${direction}`)
  return response.data.data
}

export async function getPurchaseOrderPanel(id: number, key: PurchaseOrderPanelKey, signal?: AbortSignal) {
  const response = await apiClient.get<ItemResponse<PurchaseOrderPanel>>(
    `/purchasing/purchase-orders/${id}/${panelPaths[key]}`,
    { signal },
  )
  return response.data.data
}

export async function updatePurchaseOrderClassifications(id: number, update: PurchaseOrderClassificationUpdate) {
  const response = await apiClient.patch<ItemResponse<PurchaseOrderClassificationPanel>>(
    `/purchasing/purchase-orders/${id}/${panelPaths.classifications}`,
    update,
  )
  return response.data.data
}

export async function getPurchaseOrderEditor(id: number, signal?: AbortSignal) {
  const response = await apiClient.get<ItemResponse<PurchaseOrderEditor>>(`/purchasing/purchase-orders/${id}/edit`, { signal })
  return response.data.data
}

export async function getPurchaseOrderRemoval(id: number, signal?: AbortSignal) {
  const response = await apiClient.get<ItemResponse<PurchaseOrderRemoval>>(`/purchasing/purchase-orders/${id}/removal`, { signal })
  return response.data.data
}

export async function getPurchaseOrderConfirmation(id: number, signal?: AbortSignal) {
  const response = await apiClient.get<ItemResponse<PurchaseOrderConfirmation>>(`/purchasing/purchase-orders/${id}/actions/confirmation`, { signal })
  return response.data.data
}

export async function getPurchaseOrderConversion(id: number, signal?: AbortSignal) {
  const response = await apiClient.get<ItemResponse<PurchaseOrderConversion>>(
    `/purchasing/purchase-orders/${id}/actions/quote-conversion`, { signal },
  )
  return response.data.data
}

export async function convertPurchaseOrder(id: number, target: PurchaseOrderConversionTarget, data: PurchaseOrderConversion) {
  const response = await apiClient.patch<ItemResponse<PurchaseOrder>>(
    `/purchasing/purchase-orders/${id}/actions/quote-conversion`,
    { target, revision: data.revision, legacyVersion: data.legacyVersion },
  )
  return response.data.data
}

export async function getPurchaseOrderAuthorization(id: number, signal?: AbortSignal) {
  const response = await apiClient.get<ItemResponse<PurchaseOrderAuthorization>>(`/purchasing/purchase-orders/${id}/actions/authorization`, { signal })
  return response.data.data
}

export async function authorizePurchaseOrder(
  id: number, level: PurchaseOrderAuthorizationLevel, direction: PurchaseOrderAuthorizationDirection,
  { revision, classificationRevision, legacyVersion, status }: PurchaseOrderAuthorization, key: string,
) {
  const response = await apiClient.patch<ItemResponse<PurchaseOrder>>(
    `/purchasing/purchase-orders/${id}/actions/authorization`, { level, direction, revision, classificationRevision, legacyVersion, status },
    { headers: { Authorization: `Bearer ${key}` } },
  )
  return response.data.data
}

export async function searchAuthorizationSuppliers({ code, name }: PurchaseOrderSupplierSearch, signal?: AbortSignal) {
  const response = await apiClient.get<ItemResponse<PurchaseOrder["supplier"][]>>(
    "/purchasing/purchase-orders/authorization/suppliers",
    { params: { code: code || undefined, name: name || undefined }, signal },
  )
  return response.data.data
}

export async function getPurchaseOrderSupplierAction(id: number, signal?: AbortSignal) {
  const response = await apiClient.get<ItemResponse<PurchaseOrderSupplierChangeState>>(
    `/purchasing/purchase-orders/${id}/actions/change-supplier`, { signal },
  )
  return response.data.data
}

export async function replacePurchaseOrderSupplier(
  mode: PurchaseOrderSupplierChangeMode, supplierCode: string,
  { id, revision, classificationRevision, supplierRevision, legacyVersion }: PurchaseOrderSupplierChangeState, key: string,
) {
  const endpoint = mode === "action" ? "change-supplier" : "authorization/supplier"
  const response = await apiClient.patch<ItemResponse<PurchaseOrder>>(
    `/purchasing/purchase-orders/${id}/actions/${endpoint}`,
    { supplierCode, revision, classificationRevision, supplierRevision, legacyVersion },
    { headers: { Authorization: `Bearer ${key}` } },
  )
  return response.data.data
}

export async function confirmPurchaseOrder(
  id: number, mode: PurchaseOrderConfirmationMode, { revision, legacyVersion }: Pick<PurchaseOrderConfirmation, "revision" | "legacyVersion">,
) {
  const response = await apiClient.patch<ItemResponse<PurchaseOrder>>(`/purchasing/purchase-orders/${id}/actions/confirmation`, { mode, revision, legacyVersion })
  return response.data.data
}

export async function removePurchaseOrder(id: number, confirmation: PurchaseOrderRemoveInput) {
  const response = await apiClient.delete<ItemResponse<PurchaseOrderRemovalResult>>(`/purchasing/purchase-orders/${id}`, { data: confirmation })
  return response.data.data
}

export async function searchPurchaseOrderEditProducts(id: number, query: string, signal?: AbortSignal) {
  const response = await apiClient.get<ItemResponse<PurchaseOrderEditProduct[]>>(
    `/purchasing/purchase-orders/${id}/edit/products`, { params: { q: query }, signal },
  )
  return response.data.data
}

export async function editPurchaseOrder(id: number, edit: PurchaseOrderEdit) {
  const response = await apiClient.patch<ItemResponse<PurchaseOrder>>(`/purchasing/purchase-orders/${id}`, edit)
  return response.data.data
}

export async function getPurchaseOrderCreateDefaults(companyId: number, movementType?: string, signal?: AbortSignal) {
  const response = await apiClient.get<ItemResponse<PurchaseOrderCreateDefaults>>("/purchasing/purchase-orders/create", {
    params: { companyId, movementType }, signal,
  })
  return response.data.data
}

export async function searchPurchaseOrderCreateSuppliers(query: string, signal?: AbortSignal, companyId = 1, movementType?: string) {
  const response = await apiClient.get<ItemResponse<PurchaseOrderCreateSupplier[]>>(
    "/purchasing/purchase-orders/create/suppliers", { params: { q: query, companyId, movementType }, signal },
  )
  return response.data.data
}

export async function searchPurchaseOrderCreateProducts(supplierCode: string, query: string, signal?: AbortSignal, companyId = 1) {
  const response = await apiClient.get<ItemResponse<PurchaseOrderEditProduct[]>>(
    "/purchasing/purchase-orders/create/products", { params: { supplierCode, q: query, companyId }, signal },
  )
  return response.data.data
}

export async function createPurchaseOrder(input: PurchaseOrderCreateInput, companyId = 1) {
  const response = await apiClient.post<ItemResponse<PurchaseOrder>>("/purchasing/purchase-orders", input, { params: { companyId } })
  return response.data.data
}
