import pdfMake from "pdfmake/build/pdfmake"
import fonts from "pdfmake/build/vfs_fonts"
import type { Content, TableCell, TDocumentDefinitions } from "pdfmake/interfaces"

import { sandboxInvoicePrintFormat } from "@/features/sales/invoicing/constants"
import type { Invoice, InvoicePrintCompany, SandboxInvoiceStamp } from "@/features/sales/invoicing/model"
import logo from "./tuvansa-invoice-logo.jpg?inline"

pdfMake.addVirtualFileSystem(fonts)

const cfdi = "http://www.sat.gob.mx/cfd/4"
const tfd = "http://www.sat.gob.mx/TimbreFiscalDigital"
const attr = (element: Element, name: string) => element.getAttribute(name) ?? ""
const nodes = (parent: Element, name: string) => Array.from(parent.getElementsByTagNameNS(cfdi, name))
const money = new Intl.NumberFormat("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const precise = new Intl.NumberFormat("es-MX", { minimumFractionDigits: 5, maximumFractionDigits: 6 })
const asMoney = (value: string | number) => money.format(Number(value))
const left = 9
const right = 29
const labelWidth = 36

function fiscalDate(value: string) {
  const [date, time] = value.split("T")
  const [year, month, day] = date.split("-")
  return day ? [day + "/" + month + "/" + year, time].filter(Boolean).join(" ") : value
}

function readFiscalXml(bytes: Uint8Array, invoice: Invoice, uuid: string) {
  const encoding = bytes[0] === 255 && bytes[1] === 254 ? "utf-16le" : bytes[0] === 254 && bytes[1] === 255 ? "utf-16be" : "utf-8"
  const doc = new DOMParser().parseFromString(new TextDecoder(encoding, { fatal: true }).decode(bytes), "application/xml")
  const root = doc.documentElement
  const issuer = nodes(root, "Emisor")[0]
  const receiver = nodes(root, "Receptor")[0]
  const stamp = root.getElementsByTagNameNS(tfd, "TimbreFiscalDigital")[0]
  const items = nodes(root, "Concepto")
  const taxes = Array.from(root.children).find(node => node.namespaceURI === cfdi && node.localName === "Impuestos")
  const documentNumber = attr(root, "Serie") + attr(root, "Folio")
  if (root.namespaceURI !== cfdi || root.localName !== "Comprobante" || attr(root, "Version") !== "4.0"
    || !issuer || !receiver || !stamp || !taxes || !attr(root, "Sello")
    || !attr(stamp, "UUID") || attr(stamp, "UUID").toLowerCase() !== uuid.toLowerCase()
    || documentNumber !== invoice.number || items.length !== invoice.lines.length || !items.length
    || Math.round(Number(attr(root, "Total")) * 100) !== Math.round(invoice.totals.total * 100)) {
    throw new Error("El XML del timbre no coincide con la factura.")
  }
  return { root, issuer, receiver, stamp, items, taxes }
}

function section(label: string, contents: Content[]): Content {
  return {
    layout: {
      hLineWidth: index => index === 0 ? 0.6 : 0, vLineWidth: index => index === 1 ? 0.6 : 0,
      paddingLeft: index => index === 0 ? 0 : 3, paddingRight: () => 2,
      paddingTop: () => 2, paddingBottom: () => 4,
    },
    table: { widths: [labelWidth, "*"], dontBreakRows: true, body: [[label, { stack: contents }]] },
  }
}

const itemWidths = [34, 50, 51, 41, 21, 22, 23, 31, 45, 44, 35, 23, "*"]
const itemLabels = ["Clave P/S", "Código interno", "GTIN/SKU", "Identificación", "Clave", "Unidad", "C/Pack",
  "Cantidad", "Valor unitario", "Importe", "Descuento", "% Des.", "Importe neto"]

function itemRow(cells: string[], headings = false): Content {
  const body = [cells.map<TableCell>((text, index) => ({
    text, alignment: index >= 7 ? "right" : "left", ...(headings && { fillColor: "#dedede", fontSize: 6.35 }),
  }))]
  return {
    layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: () => 1, paddingRight: () => 1 },
    table: { widths: itemWidths, body },
  }
}

function taxLine(tax: Element) {
  return "Impuesto trasladado  " + attr(tax, "Impuesto") + " - IVA    Base: " + asMoney(attr(tax, "Base"))
    + "    Factor: " + attr(tax, "TipoFactor") + " " + attr(tax, "TasaOCuota") + "    Importe: " + asMoney(attr(tax, "Importe"))
}

function itemsTable(items: Element[], invoice: Invoice): Content {
  const rows = items.map<TableCell[]>((item, index) => {
    const line = invoice.lines[index]
    const gross = Number(attr(item, "Importe"))
    const discount = Number(attr(item, "Descuento"))
    return [{ text: String(index + 1).padStart(4, "0"), alignment: "center" }, {
      stack: [
        itemRow([
          attr(item, "ClaveProdServ"), line.productCode, line.sku, attr(item, "NoIdentificacion"),
          attr(item, "ClaveUnidad"), attr(item, "Unidad") || line.unit, Number(line.package) !== 0 ? line.package : "",
          asMoney(attr(item, "Cantidad")),
          precise.format(Number(attr(item, "ValorUnitario"))), asMoney(gross), discount ? asMoney(discount) : "",
          (gross ? Math.round(discount / gross * 10000) / 100 : 0) + " %", asMoney(gross - discount),
        ]),
        { text: "Descripción: " + attr(item, "Descripcion"), margin: [33, 0, 0, 1] },
        ...nodes(item, "Traslado").map<Content>(tax => ({ text: taxLine(tax), margin: [33, 0, 0, 1] })),
      ],
    }]
  })
  return {
    layout: {
      hLineWidth: index => index === 0 ? 0.6 : 0, vLineWidth: index => index === 1 ? 0.6 : 0,
      paddingLeft: index => index === 0 ? 0 : 2, paddingRight: () => 2,
      paddingTop: () => 0, paddingBottom: index => index === 0 ? 0 : 3,
    },
    table: {
      headerRows: 1, widths: [labelWidth, "*"], dontBreakRows: true, body: [["CONCEPTO", itemRow(itemLabels, true)], ...rows],
    },
  }
}

function amount(label: string, value: string, bold = false): Content {
  return { columns: [{ text: label, alignment: "right", bold }, { width: 55, text: asMoney(value), alignment: "right", bold }] }
}

function seal(label: string, value: string): Content {
  return { stack: [{ text: label }, { text: value, fontSize: 6, wordBreak: "break-all", margin: [14, 0, 4, 2] }] }
}

export async function createOmnisInvoicePdf(xml: Blob, invoice: Invoice, uuid: string, words: string, provider: SandboxInvoiceStamp["provider"], company?: InvoicePrintCompany) {
  const { root, issuer, receiver, stamp, items, taxes } = readFiscalXml(new Uint8Array(await xml.arrayBuffer()), invoice, uuid)
  const total = attr(root, "Total")
  const currency = attr(root, "Moneda")
  const issuerSeal = attr(root, "Sello")
  const fiscalUuid = attr(stamp, "UUID")
  const qr = new URL("https://verificacfdi.facturaelectronica.sat.gob.mx/default.aspx")
  qr.search = new URLSearchParams({
    id: fiscalUuid, re: attr(issuer, "Rfc"), rr: attr(receiver, "Rfc"), tt: total, fe: issuerSeal.slice(-8),
  }).toString()
  const chain = "||" + ["Version", "UUID", "FechaTimbrado", "RfcProvCertif", "Leyenda", "SelloCFD", "NoCertificadoSAT"]
    .map(name => attr(stamp, name)).filter(Boolean).join("|") + "||"
  const days = invoice.dates.issuedAt && invoice.dates.dueAt
    ? Math.round((Date.parse(invoice.dates.dueAt) - Date.parse(invoice.dates.issuedAt)) / 86400000) : null
  const paymentMethod = attr(root, "MetodoPago")
  const paymentForm = attr(root, "FormaPago")

  const definition: TDocumentDefinitions = {
    pageSize: "LETTER",
    pageMargins: [left, company ? 124 : 101, right, 21],
    defaultStyle: { font: "Roboto", fontSize: 6.8, lineHeight: 1.08 },
    info: { title: invoice.number + " · " + sandboxInvoicePrintFormat + " · Sandbox" },
    header: page => ({
      margin: [left, 8, right, 0],
      columnGap: 6,
      columns: [
        { width: 122, stack: [
          { image: logo, width: 122, height: 56, margin: [0, 1, 0, 3] },
          ...(company?.name ? [{ text: company.name, bold: true, fontSize: 7.5 }] : []),
          ...(company?.addressLines ?? []).map(text => ({ text, fontSize: 6.6 })),
        ] },
        { width: "*", stack: [
          { text: "ESTE DOCUMENTO ES UNA REPRESENTACIÓN IMPRESA DE UN CFDI" },
          { text: "CFDI versión 4.0    Tipo de comprobante: " + attr(root, "TipoDeComprobante") + " - INGRESO" },
          { text: "UUID: " + fiscalUuid },
          { text: "Serie: " + attr(root, "Serie") + "  Folio: " + attr(root, "Folio") + "  [" + invoice.number + "]"
            + (invoice.deliveryNote ? "    Remisión: " + invoice.deliveryNote : ""), fontSize: 8, bold: true },
          { text: "Método de pago: " + paymentMethod + (paymentMethod === "PPD" ? " - Pago en parcialidades o diferido" : "") },
          { text: "Forma de pago: " + paymentForm + (paymentForm === "99" ? " - Por definir" : "") },
          { text: `${provider === "factura-digital" ? "FACTURA DIGITAL" : "FACTURAMA"} SANDBOX · SIN VALIDEZ FISCAL`, color: "#9b1c1c", bold: true, margin: [0, 3, 0, 0] },
        ] },
        { width: 116, alignment: "right", stack: [
          { text: "Página: " + page },
          { text: "Fecha y hora: " + fiscalDate(attr(root, "Fecha")) },
          { text: "Certificado: " + attr(root, "NoCertificado") },
          { text: "Moneda: " + currency + "   Tipo de cambio: " + (attr(root, "TipoCambio") || invoice.currency.exchangeRate) },
          ...(days !== null && days > 0 ? [{ text: "Condiciones de pago: Crédito " + days + " días" }] : []),
          { text: "Lugar de expedición: " + attr(root, "LugarExpedicion") },
        ] },
        { width: 80, qr: qr.href, fit: 80, eccLevel: "M" },
      ],
    }),
    content: [
      section("EMISOR", [
        { text: attr(issuer, "Nombre") },
        { text: "RFC: " + attr(issuer, "Rfc") + "    Régimen fiscal: " + attr(issuer, "RegimenFiscal") },
        { text: "Referencia: " + invoice.orderNumber + "    Almacén: " + invoice.warehouse + "    Agente: " + invoice.attention },
      ]),
      section("RECEPTOR", [
        { text: attr(receiver, "Nombre") },
        { text: "RFC: " + attr(receiver, "Rfc") + "    Uso del CFDI: " + attr(receiver, "UsoCFDI")
          + "    Régimen fiscal: " + attr(receiver, "RegimenFiscalReceptor") },
        { text: "Código de cliente: " + invoice.customer.code + "    Pedido: " + invoice.customerOrderNumber },
        { text: "Domicilio fiscal: C.P. " + attr(receiver, "DomicilioFiscalReceptor") },
      ]),
      itemsTable(items, invoice),
      section("TOTALES", [{
        columns: [
          { width: "*", stack: [
            ...nodes(taxes, "Traslado").map(tax => ({ text: taxLine(tax) })),
            { text: words + " " + currency, bold: true, margin: [0, 4, 0, 0] },
          ] },
          { width: 148, stack: [
            amount("Subtotal:", attr(root, "SubTotal")),
            ...(Number(attr(root, "Descuento")) ? [amount("Descuento:", attr(root, "Descuento"))] : []),
            amount("Impuestos trasladados:", attr(taxes, "TotalImpuestosTrasladados")),
            amount("TOTAL:", total, true),
          ] },
        ],
      }]),
      section("SELLOS", [
        { text: "Timbre versión: " + attr(stamp, "Version") + "    Fecha y hora de timbrado: " + fiscalDate(attr(stamp, "FechaTimbrado"))
          + "    RFC del PAC: " + attr(stamp, "RfcProvCertif") + "    Certificado del SAT: " + attr(stamp, "NoCertificadoSAT") },
        seal("Sello del emisor:", issuerSeal),
        seal("Sello del SAT:", attr(stamp, "SelloSAT")),
        seal("Cadena original del complemento de certificación digital del SAT:", chain),
      ]),
      { text: "TF-CR-14   |   DOCUMENTO DE PRUEBA · SIN VALIDEZ FISCAL",
        margin: [0, 2, 0, 0], color: "#9b1c1c", bold: true },
    ],
  }
  return pdfMake.createPdf(definition).getBlob()
}
