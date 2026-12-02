import { queryOptions } from "@tanstack/react-query"
import { clientKeys } from "@/features/accounts-receivable/clients/logic"
import { getClientFiscal, getClientFiscalVerification } from "@/features/accounts-receivable/clients/services/client-fiscal-service"

export const clientFiscalQueryOptions = (id: number) => queryOptions({
  queryKey: [...clientKeys.detail(id), "fiscal-verification"],
  queryFn: ({ signal }) => getClientFiscal(id, signal),
  staleTime: 0,
})

export const clientFiscalVerificationQueryOptions = (id: number) => queryOptions({
  queryKey: [...clientKeys.detail(id), "fiscal-verification", "preview"],
  queryFn: ({ signal }) => getClientFiscalVerification(id, signal),
  staleTime: 0,
  refetchOnMount: "always",
})
