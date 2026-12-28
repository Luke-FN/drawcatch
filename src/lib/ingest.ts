import { parseMoney } from "./money";
import { mappedValue } from "./mapping";
import type { BuilderPo, ColumnMap, Invoice, PoType, PriceBookEntry } from "./types";

function asBool(value: string, fallback = true): boolean {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return fallback;
  if (["0", "false", "no", "n", "missing"].includes(normalized)) return false;
  return true;
}

function asPoType(value: string, poNumber: string): PoType {
  const normalized = `${value} ${poNumber}`.toLowerCase();
  return normalized.includes("vpo") || normalized.includes("-v-") ? "vpo" : "po";
}

function asPortalStatus(value: string): "open" | "closed" {
  return value.trim().toLowerCase() === "closed" ? "closed" : "open";
}

export function recordsToPos(records: Record<string, string>[], mapping: ColumnMap): BuilderPo[] {
  return records
    .map((record) => {
      const amount = parseMoney(mappedValue(record, mapping, "amount"));
      const lot = mappedValue(record, mapping, "lot");
      const poNumber = mappedValue(record, mapping, "po_number");
      if (!lot && !poNumber) return null;
      if (amount == null) return null;
      return {
        lot: lot || poNumber,
        address: mappedValue(record, mapping, "address"),
        community: mappedValue(record, mapping, "community"),
        builder: mappedValue(record, mapping, "builder") || "Unknown builder",
        poNumber: poNumber || lot,
        poType: asPoType(mappedValue(record, mapping, "po_type"), poNumber),
        stage: mappedValue(record, mapping, "stage"),
        trade: mappedValue(record, mapping, "trade"),
        amount,
        portalStatus: asPortalStatus(mappedValue(record, mapping, "portal_status")),
        onPortal: asBool(mappedValue(record, mapping, "on_portal"), true),
      } satisfies BuilderPo;
    })
    .filter((row): row is BuilderPo => row != null);
}

export function recordsToInvoices(records: Record<string, string>[], mapping: ColumnMap): Invoice[] {
  return records
    .map((record, index) => {
      const amount = parseMoney(mappedValue(record, mapping, "amount"));
      const lot = mappedValue(record, mapping, "lot");
      if (amount == null || (!lot && !mappedValue(record, mapping, "invoice_number"))) return null;
      return {
        invoiceNumber: mappedValue(record, mapping, "invoice_number") || `INV-${index + 1}`,
        lot: lot || mappedValue(record, mapping, "invoice_number"),
        address: mappedValue(record, mapping, "address"),
        builder: mappedValue(record, mapping, "builder") || "Unknown builder",
        poNumber: mappedValue(record, mapping, "po_number"),
        stage: mappedValue(record, mapping, "stage"),
        trade: mappedValue(record, mapping, "trade"),
        amount,
        invoiceDate: mappedValue(record, mapping, "invoice_date"),
      } satisfies Invoice;
    })
    .filter((row): row is Invoice => row != null);
}

export function recordsToPriceBook(
  records: Record<string, string>[],
  mapping: ColumnMap,
): PriceBookEntry[] {
  return records
    .map((record) => {
      const amount = parseMoney(mappedValue(record, mapping, "amount"));
      const stage = mappedValue(record, mapping, "stage");
      if (amount == null || !stage) return null;
      return {
        builder: mappedValue(record, mapping, "builder"),
        stage,
        trade: mappedValue(record, mapping, "trade"),
        amount,
      } satisfies PriceBookEntry;
    })
    .filter((row): row is PriceBookEntry => row != null);
}
