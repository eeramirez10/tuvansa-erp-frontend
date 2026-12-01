import { bankMoney } from "@/features/treasury/banking/logic"
import type { BankAccount, BankCheckPrint } from "@/features/treasury/banking/model"

const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }
const text = (value: string) => value.replace(/[&<>"']/g, (character) => entities[character])

export function buildBankCheckPrintDocument(check: BankCheckPrint, account: Pick<BankAccount, "code" | "name">) {
  const title = `Cheque ${text(check.checkNumber)}`
  const date = check.date.split("-").reverse().join("/")
  const amount = `$ ${bankMoney(check.amount)}`
  return `<!doctype html>
  <html lang="es-MX"><head><meta charset="utf-8"><title>${title}</title>
    <style>
      @page { size: letter; margin: 16mm; }
      body { margin: 0 auto; max-width: 184mm; padding: 10mm; color: #181818; font: 11pt Arial, sans-serif; }
      @media print { body { max-width: none; padding: 0; } }
      section { break-inside: avoid; }
      h1 { margin: 0; font-size: 17pt; }
      header { border-bottom: 2px solid #292929; display: flex; justify-content: space-between; gap: 10pt; align-items: baseline; padding-bottom: 8pt; }
      dl { display: grid; grid-template-columns: max-content 1fr; gap: 6pt 12pt; }
      dt { font-weight: bold; }
      dd { margin: 0; overflow-wrap: anywhere; }
      .amount { font-weight: bold; }
      .deposit-mark { font-size: 10pt; font-weight: bold; }
      .policy { margin-top: 20pt; border-top: 1px solid #555; padding-top: 3pt; }
    </style>
  </head><body>
    <section aria-label="Cheque">
      <header><h1>${title}</h1><p>${text(date)}</p></header>
      <dl>
        <dt>Beneficiario</dt><dd>${text(check.beneficiary)}</dd>
        <dt>Importe</dt><dd class="amount">${amount}</dd>
        <dt>Importe con letra</dt><dd>${text(check.amountInWords)}</dd>
      </dl>
      <p class="deposit-mark">PARA ABONO EN CUENTA DEL BENEFICIARIO</p>
    </section>
    <section class="policy" aria-label="Póliza">
      <dl>
        <dt>Póliza</dt><dd>${text(check.policyNumber)}</dd>
        <dt>Cuenta</dt><dd>${text(account.code)} · ${text(account.name)}</dd>
        <dt>Cargo</dt><dd>$ 0.00</dd>
        <dt>Abono</dt><dd>${amount}</dd>
      </dl>
    </section>
  </body></html>`
}
