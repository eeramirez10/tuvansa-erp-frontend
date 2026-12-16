export const companySessionKey = "tuvansa.companyId"

export function readTabCompanyId() {
  const raw = sessionStorage.getItem(companySessionKey)
  const id = Number(raw)
  return Number.isSafeInteger(id) && id > 0 && String(id) === raw ? id : undefined
}
