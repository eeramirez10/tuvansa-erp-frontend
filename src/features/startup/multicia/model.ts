export interface Company {
  id: number
  alias: string
  description: string
  enabled: boolean
  readOnly?: boolean
}

export interface CompanyContext {
  company: Company
  databaseAlias: string
  warehouseCode: string
  locationId: number
  readOnly?: boolean
}
