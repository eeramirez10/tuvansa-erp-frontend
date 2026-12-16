import { isAxiosError } from "axios"
import { replace, type MiddlewareFunction } from "react-router"

import { queryClient } from "@/app/providers/query-client"
import { paths } from "@/app/router/paths"
import { readTabCompanyId } from "@/shared/api/company-storage"
import {
  companyContextQueryOptions,
  companyModulePath,
  companySessionKey,
  isReadOnlyCompany,
  startupPathFor,
} from "@/features/startup/multicia/logic"

export const requireCompanyContext: MiddlewareFunction = async ({ url }, next) => {
  const currentUrl = new URL(window.location.href)
  // React Router omits the fragment from requests to loaders.
  const destination = url.pathname === currentUrl.pathname && url.search === currentUrl.search
    ? currentUrl
    : url

  const id = readTabCompanyId()
  if (id === undefined) {
    sessionStorage.removeItem(companySessionKey)
    throw replace(startupPathFor(destination))
  }

  const context = await queryClient.fetchQuery(companyContextQueryOptions(id)).catch(error => {
    if (isAxiosError(error) && [400, 403, 404].includes(error.response?.status ?? 0)) {
      sessionStorage.removeItem(companySessionKey)
      throw replace(startupPathFor(destination))
    }
    throw new Error("No se pudo validar la compañía. Vuelve a intentar abrir el ERP.", { cause: error })
  })

  if (isReadOnlyCompany(context) && !companyModulePath(url.pathname)) {
    if (url.pathname === paths.home) throw replace(paths.inventoryProducts)
    throw new Response("Esta pantalla solo está disponible en México.", { status: 403 })
  }

  return next()
}
