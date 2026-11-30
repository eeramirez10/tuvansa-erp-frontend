import { apiClient } from "@/shared/api/api-client"
import type { CompanyChange, CompanyDetails, CompanySection, CompanySectionName } from "../model"

const base = "/general-data/company"
type Response<T> = { data: T }

export async function getCompany(contextual: boolean, signal?: AbortSignal) {
  return (await apiClient.get<Response<CompanyDetails>>(base, {
    params: contextual ? { contextual: true } : undefined, signal,
  })).data.data
}

export async function getCompanySection(section: CompanySectionName, signal?: AbortSignal) {
  return (await apiClient.get<Response<CompanySection>>(`${base}/${section}`, { signal })).data.data
}

export async function saveCompanySection({ section, ...payload }: CompanyChange) {
  return (await apiClient.patch<Response<CompanySection>>(`${base}/${section}`, payload)).data.data
}

