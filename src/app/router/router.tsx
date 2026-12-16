import { createBrowserRouter, redirect } from "react-router"

import { ErpLayout } from "@/app/layouts/erp-layout"
import { PageNavigationOutlet } from "@/app/router/page-navigation-outlet"
import { RootErrorBoundary } from "@/app/router/root-error-boundary"
import { RouteLoadingFallback } from "@/app/router/route-loading-fallback"
import { paths } from "@/app/router/paths"
import { requireCompanyContext } from "@/features/startup/multicia/company-context-middleware"
import { requireWebSession } from "@/features/general-data/users/require-web-session"
import { catalogLinks } from "@/features/general-data/catalogs/model"

export const router = createBrowserRouter([
  {
    element: <PageNavigationOutlet standalone />,
    ErrorBoundary: RootErrorBoundary,
    HydrateFallback: RouteLoadingFallback,
    children: [
      {
        path: paths.signIn,
        lazy: () => import("@/features/general-data/users/sign-in-route"),
      },
      {
        path: paths.activateAccount,
        lazy: () => import("@/features/general-data/users/activation-route"),
      },
      {
        path: paths.startup,
        middleware: [requireWebSession],
        loader: () => null,
        lazy: () => import("@/features/startup/multicia/startup-route"),
      },
    ],
  },
  {
    Component: ErpLayout,
    ErrorBoundary: RootErrorBoundary,
    HydrateFallback: RouteLoadingFallback,
    middleware: [requireWebSession, requireCompanyContext],
    loader: () => null,
    children: [
      {
        path: paths.generalData.slice(1),
        lazy: () => import("@/features/general-data/company/company-route"),
      },
      {
        path: paths.companyDetails.slice(1),
        lazy: () => import("@/features/general-data/company/company-route"),
      },
      {
        path: paths.behaviors.slice(1),
        lazy: () => import("@/features/general-data/behaviors/behaviors-route"),
      },
      {
        path: `${paths.movementTypes.slice(1)}/:movementId?`,
        lazy: () => import("@/features/general-data/movement-types/movement-types-route"),
      },
      ...Object.values(catalogLinks).map(({ path }) => ({
        path: `${path.slice(1)}/:catalogId?`,
        lazy: () => import("@/features/general-data/catalogs/catalog-route"),
      })),
      {
        path: `${paths.users.slice(1)}/:userId?`,
        lazy: () => import("@/features/general-data/users/users-route"),
      },
      {
        index: true,
        lazy: () => import("@/features/workspace/workspace-route"),
      },
      {
        path: "inventarios/productos/:productId?",
        lazy: () =>
          import("@/features/inventories/products/inventory-products-route"),
      },
      {
        path: "inventarios/reportes/inventario-por-familia",
        loader: ({ request }) => { const url = new URL(request.url); return redirect(paths.inventoryByFamily + url.search + url.hash) },
      },
      {
        path: paths.inventoryByFamily.slice(1),
        lazy: () => import("@/features/inventories/reports/inventory-by-family-route"),
      },
      {
        path: "ventas/reportes/ventas-por-familia",
        loader: ({ request }) => { const url = new URL(request.url); return redirect(paths.salesByFamily + url.search + url.hash) },
      },
      {
        path: paths.salesByFamily.slice(1),
        lazy: () => import("@/features/sales/reports/sales-by-family-route"),
      },
      {
        path: "cuentas-por-cobrar/clientes/:clientId?",
        lazy: () =>
          import("@/features/accounts-receivable/clients/accounts-receivable-clients-route"),
      },
      {
        path: "cuentas-por-pagar/proveedores/:supplierId?",
        lazy: () =>
          import("@/features/accounts-payable/suppliers/accounts-payable-suppliers-route"),
      },
      {
        path: "recepciones/:purchaseReceptionId?",
        lazy: () =>
          import("@/features/purchasing/purchase-receptions/purchase-receptions-route"),
      },
      {
        path: "ordenes-compra/:purchaseOrderId?",
        lazy: () =>
          import("@/features/purchasing/purchase-orders/purchase-orders-route"),
      },
      {
        path: "pedidos/:orderId?",
        lazy: () => import("@/features/sales/orders/sales-orders-route"),
      },
      {
        path: "facturacion/:invoiceId?",
        lazy: () => import("@/features/sales/invoicing/sales-invoicing-route"),
      },
      {
        path: "contabilidad/reportes/estado-de-resultados",
        lazy: () => import("@/features/accounting/reports/income-statement-route"),
      },
      {
        path: paths.collectionCommissions.slice(1),
        lazy: () => import("@/features/sales/commissions/collection-commissions-route"),
      },
      {
        path: "contabilidad/reportes/comisiones-por-cobranza",
        lazy: () => import("@/features/sales/commissions/collection-commissions-legacy-route"),
      },
      {
        path: "contabilidad/polizas/:policyId?",
        lazy: () => import("@/features/accounting/policies/accounting-policies-route"),
      },
      {
        path: "bancos/:bankAccountId?",
        lazy: () => import("@/features/treasury/banking/treasury-banking-route"),
      },
    ],
  },
])
