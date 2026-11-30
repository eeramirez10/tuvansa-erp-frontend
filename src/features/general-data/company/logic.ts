import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"
import { getCompany, getCompanySection } from "./services/company-service"
import type { CompanySection } from "./model"

export const companyKey = ["general-data", "company"] as const
export const companyOptions = (contextual: boolean) => queryOptions({
  queryKey: [...companyKey, "main", contextual],
  queryFn: ({ signal }) => getCompany(contextual, signal),
})

export const companySectionOptions = (section: CompanySection["section"]) => queryOptions({
  queryKey: [...companyKey, "section", section],
  queryFn: ({ signal }) => getCompanySection(section, signal),
})

export const companyFormSchema = z.object({
  values: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
})
export type CompanyForm = z.infer<typeof companyFormSchema>

