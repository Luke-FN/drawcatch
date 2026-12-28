import { toCsv } from "./csv";
import { SAMPLE_INVOICES, SAMPLE_POS, SAMPLE_PRICE_BOOK } from "./sample-data";

export function samplePosCsv(): string {
  return toCsv([
    [
      "lot",
      "address",
      "community",
      "builder",
      "po_number",
      "po_type",
      "stage",
      "trade",
      "amount",
      "portal_status",
      "on_portal",
    ],
    ...SAMPLE_POS.map((row) => [
      row.lot,
      row.address,
      row.community,
      row.builder,
      row.poNumber,
      row.poType,
      row.stage,
      row.trade,
      row.amount.toFixed(2),
      row.portalStatus,
      row.onPortal ? "yes" : "no",
    ]),
  ]);
}

export function sampleInvoicesCsv(): string {
  return toCsv([
    ["invoice_number", "lot", "address", "builder", "po_number", "stage", "trade", "amount", "invoice_date"],
    ...SAMPLE_INVOICES.map((row) => [
      row.invoiceNumber,
      row.lot,
      row.address,
      row.builder,
      row.poNumber,
      row.stage,
      row.trade,
      row.amount.toFixed(2),
      row.invoiceDate,
    ]),
  ]);
}

export function samplePriceBookCsv(): string {
  return toCsv([
    ["builder", "stage", "trade", "amount"],
    ...SAMPLE_PRICE_BOOK.map((row) => [row.builder, row.stage, row.trade, row.amount.toFixed(2)]),
  ]);
}
