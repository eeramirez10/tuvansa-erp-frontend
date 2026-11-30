import { queryOptions } from "@tanstack/react-query"
import { paths } from "@/app/router/paths"
import type { DirectoryFilters, DirectoryUser } from "./model"
import { listUsers, readPermissionGroup, readUser, readWebSession } from "./services/users-service"

export const webSessionKey = ["web-session"] as const
export const userDirectoryKey = ["general-data"] as const
export const initialDirectoryFilters: DirectoryFilters = { search: "", offset: 0, limit: 25 }
export const webSessionOptions = queryOptions({ queryKey: webSessionKey, queryFn: readWebSession, staleTime: 30_000, retry: false })
export const usersOptions = (filters: DirectoryFilters) => queryOptions({
  queryKey: [...userDirectoryKey, "users", filters], queryFn: ({ signal }) => listUsers(filters, signal), retry: false,
})
export const userDetailOptions = (userId: string, filters = initialDirectoryFilters) => queryOptions({
  queryKey: [...userDirectoryKey, "user", userId, filters], queryFn: ({ signal }) => readUser(userId, filters, signal), retry: false,
})
export const permissionGroupOptions = (group: number) => queryOptions({
  queryKey: [...userDirectoryKey, "permissions", group], queryFn: () => readPermissionGroup(group), retry: false,
})

export function directoryState(user: DirectoryUser) {
  if (!user.effectiveActive) return "Inactivo"
  return user.configured ? "Activo" : "Por activar"
}

export function readUserFilters(params: URLSearchParams): DirectoryFilters {
  const group = params.get("group")
  const state = params.get("state")
  return {
    ...initialDirectoryFilters,
    search: (params.get("search") ?? "").trim().slice(0, 100),
    group: group !== null && /^\d{1,2}$/.test(group) && Number(group) <= 41 ? Number(group) : undefined,
    state: state === "active" || state === "inactive" || state === "pending" ? state : undefined,
  }
}

export function userPath(id: string, filters: DirectoryFilters = initialDirectoryFilters) {
  const params = new URLSearchParams()
  if (filters.search) params.set("search", filters.search)
  if (filters.group !== undefined) params.set("group", String(filters.group))
  if (filters.state) params.set("state", filters.state)
  return `${paths.users}/${id}${params.size ? `?${params}` : ""}`
}

export function signInPath(destination: string) {
  if (destination === paths.home) return paths.signIn
  return `${paths.signIn}?${new URLSearchParams({ volver: destination })}`
}
