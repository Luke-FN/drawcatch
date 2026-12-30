import { normalizeHeader, parseCsv } from "./csv";
import type { ColumnMap, DetectedMapping } from "./types";

const PO_FIELDS = [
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
] as const;

const INVOICE_FIELDS = [
  "invoice_number",
  "lot",
  "address",
  "builder",
  "po_number",
  "stage",
  "trade",
  "amount",
  "invoice_date",
] as const;

const PRICE_FIELDS = ["builder", "stage", "trade", "amount"] as const;

const ALIASES: Record<string, string[]> = {
  lot: ["lot", "lot_id", "lot_number", "lot_no", "job", "job_number"],
  address: ["address", "street", "site_address", "job_address"],
  community: ["community", "subdivision", "neighborhood"],
  builder: ["builder", "builder_name", "customer", "gc"],
  po_number: ["po_number", "po", "po_no", "vpo", "vpo_number", "purchase_order", "po_vpo"],
  po_type: ["po_type", "type", "document_type", "kind"],
  stage: ["stage", "cost_code", "phase", "draw", "description"],
  trade: ["trade", "scope", "division"],
  amount: ["amount", "po_amount", "total", "value", "invoice_amount", "price", "book_amount"],
  portal_status: ["portal_status", "status", "po_status"],
  on_portal: ["on_portal", "portal", "on_builder_portal"],
  invoice_number: ["invoice_number", "invoice", "invoice_no", "inv", "inv_number"],
  invoice_date: ["invoice_date", "date", "billed_date"],
};

export const FIELD_SETS = {
  pos: PO_FIELDS,
  invoices: INVOICE_FIELDS,
  pricebook: PRICE_FIELDS,
};

export function detectMapping(headers: string[], fields: readonly string[]): DetectedMapping {
  const mapping: ColumnMap = {};
  const normalized = headers.map((header) => ({ header, key: normalizeHeader(header) }));
  for (const field of fields) {
    const aliases = ALIASES[field] ?? [field];
    const match = normalized.find((item) => aliases.includes(item.key));
    if (match) mapping[field] = match.header;
  }
  return { headers, mapping, fields: [...fields] };
}

export function tableFromCsv(text: string): { headers: string[]; records: Record<string, string>[] } {
  const rows = parseCsv(text);
  if (rows.length === 0) return { headers: [], records: [] };
  const headers = rows[0];
  const records = rows.slice(1).map((row) => {
    const record: Record<string, string> = {};
    headers.forEach((header, index) => {
      record[header] = row[index] ?? "";
    });
    return record;
  });
  return { headers, records };
}

export function mappedValue(record: Record<string, string>, mapping: ColumnMap, field: string): string {
  const header = mapping[field];
  if (!header) return "";
  return record[header] ?? "";
}
