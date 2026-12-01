import type { BankAccount, BankCheckPrint } from "@/features/treasury/banking/model"

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }
const text = (value: string) => value.replace(/[&<>"']/g, (character) => entities[character])

// QSANMLIL uses a zero-margin letter sheet. Coordinates are in PDF points from
// the top left, with the vertical position measured at the text baseline.
function field(value: string, x: number, baseline: number, width: number, size = 10, align: "left" | "right" = "left") {
  return `<span style="left:${x}pt;top:${baseline - size * 0.84}pt;width:${width}pt;font-size:${size}pt;text-align:${align}">${text(value)}</span>`
}

const faceAmount = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const spanishMonth = new Intl.DateTimeFormat("es-MX", { month: "long", timeZone: "UTC" })

export function buildBankCheckPrintDocument(check: BankCheckPrint, account: Pick<BankAccount, "code" | "name">) {
  const [year, month, day] = check.date.split("-")
  const monthName = spanishMonth.format(new Date(`${check.date}T00:00:00Z`)).toLocaleUpperCase("es-MX")
  const amount = check.amount.toFixed(2)
  const digits = faceAmount.format(check.amount)
  // The date and check identifier on the stub are separate native fields.
  return `<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8"><title>Cheque ${text(check.checkNumber)}</title>
<style>
  @page { size: letter; margin: 0; }
  html, body { margin: 0; }
  body { background: #eee; color: #000; font-family: Arial, sans-serif; }
  main { position: relative; width: 612pt; height: 792pt; overflow: hidden; background: white; }
  span { position: absolute; line-height: 1; overflow-wrap: anywhere; }
  @media print { body { background: white; } }
</style></head><body><main aria-label="Cheque QSANMLIL">
  <section aria-label="Cheque">
    ${field(day, 374.28, 52.8, 24)}
    ${field(month, 401.28, 52.8, 24)}
    ${field(year, 427.53, 52.8, 38)}
    ${field(digits, 444, 88.44, 84.49, 12, "right")}
    ${field(check.beneficiary, 48, 94.8, 371)}
    ${field(check.amountInWords, 27, 120.72, 522, 12)}
    ${field("PARA ABONO EN CUENTA DEL BENEFICIARIO", 48, 186.96, 390)}
  </section>
  <section aria-label="Talón">
    ${field(check.beneficiary, 37.56, 240.96, 323)}
    ${field(`${Number(day)} ${monthName}`, 367.25, 240.96, 75)}
    ${field(year, 443.44, 240.96, 32)}
    ${field(check.checkNumber, 476.57, 240.96, 91)}
    ${field(account.code, 17.28, 276.24, 82)}
    ${field(account.name, 103.54, 276.24, 277)}
    ${field("0.00", 390, 276.24, 52.09, 10, "right")}
    ${field(amount, 460, 276.24, 87.88, 10, "right")}
    ${field(check.policyNumber, 69.72, 453.72, 170, 12)}
    ${field("0.00", 390, 451.8, 52.29, 10, "right")}
    ${field(amount, 460, 451.8, 88.12, 10, "right")}
    ${field(check.beneficiary, 47.28, 511.8, 490)}
  </section>
</main></body></html>`
}
