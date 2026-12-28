import { roundMoney } from "./money";
import type {
  BuilderPo,
  Invoice,
  LedgerRow,
  PriceBookEntry,
  ReconciliationResult,
  RowStatus,
} from "./types";

function key(value: string): string {
  return value.trim().toLowerCase();
}

function priceKey(builder: string, stage: string): string {
  return `${key(builder)}::${key(stage)}`;
}

function findPrice(
  book: Map<string, PriceBookEntry>,
  builder: string,
  stage: string,
): PriceBookEntry | undefined {
  return book.get(priceKey(builder, stage)) ?? book.get(priceKey("", stage));
}

function statusLabel(status: RowStatus): string {
  switch (status) {
    case "unbilled_vpo":
      return "Approved VPO has no matching accounting invoice.";
    case "unbilled_draw":
      return "Approved builder PO or draw has no matching accounting invoice.";
    case "price_book":
      return "PO and invoice exist, but the amount differs from the contracted price book.";
    case "portal_gap":
      return "Accounting activity is missing a matching approved PO on the builder portal.";
    default:
      return "PO, invoice, and price book agree.";
  }
}

export function reconcile(
  pos: BuilderPo[],
  invoices: Invoice[],
  priceBook: PriceBookEntry[],
): ReconciliationResult {
  const book = new Map<string, PriceBookEntry>();
  for (const entry of priceBook) {
    book.set(priceKey(entry.builder, entry.stage), entry);
  }

  const invoicesByPo = new Map<string, Invoice>();
  const invoicesByLotStage = new Map<string, Invoice>();
  for (const invoice of invoices) {
    if (invoice.poNumber) invoicesByPo.set(key(invoice.poNumber), invoice);
    invoicesByLotStage.set(`${key(invoice.lot)}::${key(invoice.stage)}`, invoice);
  }

  const usedInvoices = new Set<string>();
  const rows: LedgerRow[] = [];

  for (const po of pos) {
    const invoice =
      invoicesByPo.get(key(po.poNumber)) ??
      invoicesByLotStage.get(`${key(po.lot)}::${key(po.stage)}`);
    if (invoice) usedInvoices.add(invoice.invoiceNumber || `${invoice.lot}-${invoice.poNumber}`);

    const price = findPrice(book, po.builder, po.stage);
    const billed = invoice?.amount ?? null;
    let status: RowStatus = "matched";
    let flaggedAmount = 0;

    if (!po.onPortal) {
      status = "portal_gap";
      flaggedAmount = billed ?? po.amount;
    } else if (!invoice) {
      status = po.poType === "vpo" ? "unbilled_vpo" : "unbilled_draw";
      flaggedAmount = po.amount;
    } else if (price && Math.abs((billed ?? po.amount) - price.amount) >= 0.005) {
      status = "price_book";
      flaggedAmount = roundMoney(Math.abs((billed ?? po.amount) - price.amount));
    }

    rows.push({
      id: po.poNumber || po.lot,
      lot: po.lot,
      address: po.address,
      community: po.community,
      builder: po.builder,
      poNumber: po.poNumber,
      poType: po.poType,
      stage: po.stage,
      trade: po.trade,
      poAmount: po.amount,
      invoiceNumber: invoice?.invoiceNumber ?? null,
      invoiceAmount: billed,
      invoiceDate: invoice?.invoiceDate ?? null,
      priceBookAmount: price?.amount ?? null,
      flaggedAmount: roundMoney(flaggedAmount),
      status,
      portalStatus: po.portalStatus,
      onPortal: po.onPortal,
      reason: statusLabel(status),
    });
  }

  for (const invoice of invoices) {
    const usedKey = invoice.invoiceNumber || `${invoice.lot}-${invoice.poNumber}`;
    if (usedInvoices.has(usedKey)) continue;
    const price = findPrice(book, invoice.builder, invoice.stage);
    rows.push({
      id: invoice.invoiceNumber || invoice.lot,
      lot: invoice.lot,
      address: invoice.address,
      community: "",
      builder: invoice.builder,
      poNumber: invoice.poNumber,
      poType: null,
      stage: invoice.stage,
      trade: invoice.trade,
      poAmount: null,
      invoiceNumber: invoice.invoiceNumber,
      invoiceAmount: invoice.amount,
      invoiceDate: invoice.invoiceDate,
      priceBookAmount: price?.amount ?? null,
      flaggedAmount: roundMoney(invoice.amount),
      status: "portal_gap",
      portalStatus: null,
      onPortal: false,
      reason: statusLabel("portal_gap"),
    });
  }

  const recoverableLeak = roundMoney(
    rows.filter((row) => row.status !== "matched").reduce((sum, row) => sum + row.flaggedAmount, 0),
  );
  const invoicedTotal = roundMoney(invoices.reduce((sum, invoice) => sum + invoice.amount, 0));
  const flaggedLots = new Set(rows.filter((row) => row.status !== "matched").map((row) => row.lot)).size;

  return {
    rows,
    recoverableLeak,
    builderPosChecked: pos.length,
    invoicedTotal,
    flaggedLots,
  };
}

export function statusDisplay(status: RowStatus): string {
  switch (status) {
    case "unbilled_vpo":
      return "Unbilled VPO";
    case "unbilled_draw":
      return "Unbilled draw";
    case "price_book":
      return "Price book";
    case "portal_gap":
      return "Portal gap";
    default:
      return "Matched";
  }
}

export function isMismatch(status: RowStatus): boolean {
  return status !== "matched";
}
