import type { LoaderFunctionArgs } from "react-router"
import { redirect } from "react-router"

import { getCompanyQueryClient } from "@/app/providers/query-client"
import { paths } from "@/app/router/paths"
import {
  firstActiveProductQueryOptions,
  productQueryOptions,
} from "@/features/inventories/products/logic"
import { ProductCatalogPage } from "@/features/inventories/products/pages/product-catalog-page"

export async function loader({ params }: LoaderFunctionArgs) {
  const queryClient = getCompanyQueryClient()
  if (params.productId === undefined) {
    const firstProduct = await queryClient.fetchQuery(firstActiveProductQueryOptions())
    if (!firstProduct) return null
    return redirect(paths.inventoryProduct(firstProduct.id))
  }

  const productId = Number(params.productId)
  if (!Number.isInteger(productId) || productId <= 0) {
    throw new Response("Identificador de producto inválido", { status: 400 })
  }

  await queryClient.ensureQueryData(productQueryOptions(productId))
  return null
}

export function Component() {
  return <ProductCatalogPage />
}
