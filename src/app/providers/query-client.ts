import { QueryClient } from "@tanstack/react-query"
import { readTabCompanyId } from "@/shared/api/company-storage"

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: 1,
        staleTime: 30 * 1000,
      },
    },
  })
}

export const queryClient = createQueryClient()
const companyClients = new Map<number, QueryClient>()

export function getCompanyQueryClient() {
  const companyId = readTabCompanyId()
  if (companyId === undefined) return queryClient
  let client = companyClients.get(companyId)
  if (!client) {
    client = createQueryClient()
    companyClients.set(companyId, client)
  }
  return client
}

export async function clearCompanyQueries() {
  const clients = Array.from(companyClients.values())
  companyClients.clear()
  await Promise.all(clients.map(client => client.cancelQueries()))
  clients.forEach(client => client.clear())
}
