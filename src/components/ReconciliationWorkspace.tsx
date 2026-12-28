"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { downloadText, toCsv } from "@/lib/csv";
import { recordsToInvoices, recordsToPos, recordsToPriceBook } from "@/lib/ingest";
import { detectMapping, FIELD_SETS, tableFromCsv } from "@/lib/mapping";
import { formatMoney } from "@/lib/money";
import { isMismatch, reconcile, statusDisplay } from "@/lib/reconcile";
import { SAMPLE_INVOICES, SAMPLE_POS, SAMPLE_PRICE_BOOK } from "@/lib/sample-data";
import { RESIDENTIAL_TRADES } from "@/lib/trades";
import { sampleInvoicesCsv, samplePosCsv, samplePriceBookCsv } from "@/lib/sample-csv";
import type {
  BuilderPo,
  ColumnMap,
  DetectedMapping,
  FilterId,
  Invoice,
  LedgerRow,
  PriceBookEntry,
  RowStatus,
} from "@/lib/types";

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "all", label: "All rows" },
  { id: "mismatches", label: "Mismatches" },
  { id: "unbilled_vpo", label: "Unbilled VPO" },
  { id: "unbilled_draw", label: "Unbilled PO/Draw" },
  { id: "price_book", label: "Price-Book Variance" },
  { id: "portal_gap", label: "Missing on Builder Portal" },
  { id: "matched", label: "Matched" },
  { id: "open", label: "Open" },
];

type SourceKind = "pos" | "invoices" | "pricebook";

type SourceState = {
  fileName: string;
  records: Record<string, string>[];
  detected: DetectedMapping;
};

function badgeClass(status: RowStatus): string {
  if (status === "price_book") return "bg-[#fef3c7] text-[#a16207]";
  if (status === "matched") return "bg-[#ecfdf3] text-pine";
  return "bg-[#ffe4e6] text-[#be123c]";
}

function matchesFilter(row: LedgerRow, filter: FilterId): boolean {
  if (filter === "all") return true;
  if (filter === "mismatches") return isMismatch(row.status);
  if (filter === "open") return row.portalStatus === "open" || row.status === "unbilled_vpo" || row.status === "unbilled_draw";
  return row.status === filter;
}

function matchesSearch(row: LedgerRow, query: string): boolean {
  if (!query) return true;
  const haystack = [
    row.lot,
    row.address,
    row.community,
    row.builder,
    row.poNumber,
    row.invoiceNumber,
    row.stage,
    row.trade,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

export function ReconciliationWorkspace() {
  const [pos, setPos] = useState<BuilderPo[]>(SAMPLE_POS);
  const [invoices, setInvoices] = useState<Invoice[]>(SAMPLE_INVOICES);
  const [priceBook, setPriceBook] = useState<PriceBookEntry[]>(SAMPLE_PRICE_BOOK);
  const [filter, setFilter] = useState<FilterId>("mismatches");
  const [tradeFilter, setTradeFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [sources, setSources] = useState<Partial<Record<SourceKind, SourceState>>>({});
  const [mappingOpen, setMappingOpen] = useState(false);
  const [usingSample, setUsingSample] = useState(true);
  const [sampleNotice, setSampleNotice] = useState("");

  const result = useMemo(() => reconcile(pos, invoices, priceBook), [pos, invoices, priceBook]);
  const visible = result.rows.filter(
    (row) =>
      matchesFilter(row, filter) &&
      matchesSearch(row, query.trim().toLowerCase()) &&
      (tradeFilter === "all" || row.trade === tradeFilter),
  );

  function loadSample() {
    setPos(SAMPLE_POS);
    setInvoices(SAMPLE_INVOICES);
    setPriceBook(SAMPLE_PRICE_BOOK);
    setSources({});
    setUsingSample(true);
    setFilter("mismatches");
    setTradeFilter("all");
    setQuery("");
    setExpanded(null);
    setSampleNotice("Sample builder data loaded across electrical, HVAC, plumbing, framing, drywall, siding, and roofing.");
  }

  function applySource(kind: SourceKind, next: SourceState) {
    setSources((current) => ({ ...current, [kind]: next }));
    setUsingSample(false);
    setSampleNotice("");
    if (kind === "pos") setPos(recordsToPos(next.records, next.detected.mapping));
    if (kind === "invoices") setInvoices(recordsToInvoices(next.records, next.detected.mapping));
    if (kind === "pricebook") setPriceBook(recordsToPriceBook(next.records, next.detected.mapping));
  }

  async function onFile(kind: SourceKind, file: File) {
    const text = await file.text();
    const table = tableFromCsv(text);
    const detected = detectMapping(table.headers, FIELD_SETS[kind]);
    applySource(kind, { fileName: file.name, records: table.records, detected });
    setMappingOpen(true);
  }

  function updateMapping(kind: SourceKind, field: string, header: string) {
    const current = sources[kind];
    if (!current) return;
    const mapping: ColumnMap = { ...current.detected.mapping, [field]: header };
    applySource(kind, { ...current, detected: { ...current.detected, mapping } });
  }

  function exportMismatches() {
    const rows = result.rows.filter((row) => isMismatch(row.status));
    const csv = toCsv([
      [
        "lot",
        "address",
        "builder",
        "po_number",
        "stage",
        "po_amount",
        "invoice_amount",
        "price_book",
        "flagged",
        "status",
        "reason",
      ],
      ...rows.map((row) => [
        row.lot,
        row.address,
        row.builder,
        row.poNumber,
        row.stage,
        row.poAmount?.toFixed(2) ?? "",
        row.invoiceAmount?.toFixed(2) ?? "",
        row.priceBookAmount?.toFixed(2) ?? "",
        row.flaggedAmount.toFixed(2),
        statusDisplay(row.status),
        row.reason,
      ]),
    ]);
    downloadText("drawcatch-mismatch-report.csv", csv);
  }

  return (
    <div className="min-h-screen bg-alabaster text-ink">
      <header className="border-b border-stone bg-white">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between px-6 py-4">
          <Logo />
          <Link href="/" className="text-sm text-slate hover:text-ink">
            Back to site
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-6 py-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-[32px] font-semibold tracking-[-0.04em]">PO & VPO reconciliation</h1>
            <p className="mt-1 text-[15px] text-slate">
              Upload builder and accounting CSVs. Files stay in this browser.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={loadSample}
              className="inline-flex h-10 items-center rounded-[10px] bg-pine px-4 text-sm font-medium text-white hover:bg-[#0c3d2f]"
            >
              Load Sample Builder Data
            </button>
            <button
              type="button"
              onClick={exportMismatches}
              className="inline-flex h-10 items-center rounded-[10px] border border-stone bg-white px-4 text-sm font-medium text-ink hover:bg-alabaster"
            >
              Export Mismatch Report (CSV)
            </button>
          </div>
        </div>
        {sampleNotice ? <p className="mt-3 text-sm text-pine">{sampleNotice}</p> : null}

        <section className="mt-6 grid gap-3 md:grid-cols-4">
          <Kpi label="RECOVERABLE LEAK" value={formatMoney(result.recoverableLeak)} pine />
          <Kpi label="BUILDER POS CHECKED" value={String(result.builderPosChecked)} />
          <Kpi label="INVOICED TOTAL" value={formatMoney(result.invoicedTotal)} />
          <Kpi label="FLAGGED LOTS" value={String(result.flaggedLots)} />
        </section>

        <section className="hairline mt-6 rounded-2xl bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2 className="text-[22px] font-semibold tracking-[-0.03em]">Lot-by-lot ledger</h2>
              <p className="mt-1 text-[13px] text-slate">
                {visible.length} of {result.rows.length} rows shown. Open a row to compare the PO, invoice,
                and price book.
              </p>
            </div>
            <div className="flex w-full max-w-xl flex-col gap-3 sm:flex-row">
            <label className="block w-full text-[13px] text-slate">
              Trade
              <select
                value={tradeFilter}
                onChange={(event) => setTradeFilter(event.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-stone bg-alabaster px-3 text-sm text-ink outline-none focus:border-pine"
              >
                <option value="all">All trades</option>
                {RESIDENTIAL_TRADES.map((trade) => (
                  <option key={trade} value={trade}>
                    {trade}
                  </option>
                ))}
              </select>
            </label>
            <label className="block w-full text-[13px] text-slate">
              Search
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Lot, address, builder, PO, or invoice"
                className="mt-1 h-10 w-full rounded-xl border border-stone bg-alabaster px-3 text-sm text-ink outline-none focus:border-pine"
              />
            </label>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
                  {FILTERS.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  title={item.id === "open" ? "Builder POs still open on the portal" : item.label}
                  onClick={() => setFilter(item.id)}
                  className={`rounded-full px-3 py-1.5 text-[13px] ${
                    active ? "bg-pine text-white" : "border border-stone bg-white text-slate hover:text-ink"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="mt-5 space-y-3 md:hidden">
            {visible.map((row) => {
              const open = expanded === row.id;
              return (
                <article key={row.id} className="rounded-xl border border-stone p-4">
                  <button type="button" onClick={() => setExpanded(open ? null : row.id)} className="w-full text-left">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="tabular font-mono text-[13px]">{row.lot}</p>
                        <p className="text-[13px]">{row.builder}</p>
                        <p className="text-[12px] text-slate">{row.address}</p>
                        {row.trade ? (
                          <p className="mt-1 inline-flex rounded-full bg-alabaster px-2 py-0.5 text-[11px] text-slate">
                            {row.trade}
                          </p>
                        ) : null}
                      </div>
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[12px] ${badgeClass(row.status)}`}>
                        {statusDisplay(row.status)}
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] text-slate">
                      {row.poNumber || "No PO"} · {row.stage}
                    </p>
                    <p className="tabular mt-1 font-mono text-[13px]">
                      Flagged {row.flaggedAmount ? formatMoney(row.flaggedAmount) : "—"}
                    </p>
                  </button>
                  {open ? (
                    <div className="mt-3">
                      <RowBreakdown row={row} />
                    </div>
                  ) : null}
                </article>
              );
            })}
            {visible.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate">No rows match this filter.</p>
            ) : null}
          </div>
          <div className="mt-5 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[980px] border-collapse text-left">
              <thead>
                <tr className="border-b border-stone text-[11px] tracking-[0.12em] text-slate">
                  <th className="py-3 pr-3 font-medium">LOT</th>
                  <th className="py-3 pr-3 font-medium">BUILDER</th>
                  <th className="py-3 pr-3 font-medium">PO / VPO</th>
                  <th className="py-3 pr-3 font-medium">STAGE</th>
                  <th className="py-3 pr-3 text-right font-medium">PO AMOUNT</th>
                  <th className="py-3 pr-3 text-right font-medium">INVOICE</th>
                  <th className="py-3 pr-3 text-right font-medium">FLAGGED</th>
                  <th className="py-3 text-right font-medium">STATUS</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => {
                  const open = expanded === row.id;
                  return (
                    <LedgerRows
                      key={row.id}
                      row={row}
                      open={open}
                      onToggle={() => setExpanded(open ? null : row.id)}
                    />
                  );
                })}
              </tbody>
            </table>
            {visible.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate">No rows match this filter.</p>
            ) : null}
          </div>
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-3">
          <Dropzone
            title="Builder PO/VPO CSV"
            hint="Approved purchase orders and VPOs"
            sampleName="drawcatch-sample-pos.csv"
            sampleCsv={samplePosCsv()}
            fileName={sources.pos?.fileName}
            onFile={(file) => onFile("pos", file)}
          />
          <Dropzone
            title="Accounting Invoices CSV"
            hint="QuickBooks, Knowify, or similar export"
            sampleName="drawcatch-sample-invoices.csv"
            sampleCsv={sampleInvoicesCsv()}
            fileName={sources.invoices?.fileName}
            onFile={(file) => onFile("invoices", file)}
          />
          <Dropzone
            title="Price Book CSV (optional)"
            hint="Contracted stage amounts by builder"
            sampleName="drawcatch-sample-pricebook.csv"
            sampleCsv={samplePriceBookCsv()}
            fileName={sources.pricebook?.fileName}
            onFile={(file) => onFile("pricebook", file)}
          />
        </section>

        <section className="hairline mt-4 rounded-2xl bg-white">
          <button
            type="button"
            onClick={() => setMappingOpen((open) => !open)}
            className="flex w-full items-center justify-between px-5 py-4 text-left"
          >
            <span>
              <span className="block text-[15px] font-medium">Column mapping</span>
              <span className="text-[13px] text-slate">
                {usingSample
                  ? "Sample files use DrawCatch headers. Upload a CSV to review auto-detected columns."
                  : "Auto-detected columns from the files you uploaded."}
              </span>
            </span>
            <span className="text-sm text-slate">{mappingOpen ? "Hide" : "Show"}</span>
          </button>
          {mappingOpen ? (
            <div className="grid gap-4 border-t border-stone px-5 py-4 lg:grid-cols-3">
              {(["pos", "invoices", "pricebook"] as SourceKind[]).map((kind) => {
                const source = sources[kind];
                return (
                  <div key={kind}>
                    <p className="text-[13px] font-medium">
                      {kind === "pos" ? "Builder POs" : kind === "invoices" ? "Invoices" : "Price book"}
                    </p>
                    {!source ? (
                      <p className="mt-2 text-[13px] text-slate">No uploaded file yet.</p>
                    ) : (
                      <div className="mt-2 space-y-2">
                        {source.detected.fields.map((field) => (
                          <label key={field} className="block text-[12px] text-slate">
                            {field}
                            <select
                              value={source.detected.mapping[field] ?? ""}
                              onChange={(event) => updateMapping(kind, field, event.target.value)}
                              className="mt-1 h-9 w-full rounded-lg border border-stone bg-alabaster px-2 text-[13px] text-ink"
                            >
                              <option value="">Not mapped</option>
                              {source.detected.headers.map((header) => (
                                <option key={header} value={header}>
                                  {header}
                                </option>
                              ))}
                            </select>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}

function Kpi({ label, value, pine = false }: { label: string; value: string; pine?: boolean }) {
  return (
    <article className={`rounded-2xl p-5 ${pine ? "bg-pine text-white" : "hairline bg-white"}`}>
      <p className={`text-[11px] font-medium tracking-[0.14em] ${pine ? "text-white/80" : "text-slate"}`}>
        {label}
      </p>
      <p className="tabular mt-2 font-mono text-[28px] tracking-[-0.04em]">{value}</p>
    </article>
  );
}

function LedgerRows({
  row,
  open,
  onToggle,
}: {
  row: LedgerRow;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <tr
        className={`cursor-pointer border-b border-stone/80 hover:bg-alabaster ${open ? "bg-alabaster" : ""}`}
        onClick={onToggle}
      >
        <td className="py-3 pr-3 align-top">
          <p className="tabular font-mono text-[13px]">{row.lot}</p>
          <p className="text-[12px] text-slate">{row.address}</p>
        </td>
        <td className="py-3 pr-3 align-top">
          <p className="text-[13px]">{row.builder}</p>
          <p className="text-[12px] text-slate">{row.community || "—"}</p>
        </td>
        <td className="tabular py-3 pr-3 align-top font-mono text-[13px]">{row.poNumber || "—"}</td>
        <td className="py-3 pr-3 align-top text-[13px]">
          <p>{row.stage}</p>
          {row.trade ? (
            <p className="mt-1 inline-flex rounded-full bg-alabaster px-2 py-0.5 text-[11px] text-slate">
              {row.trade}
            </p>
          ) : null}
        </td>
        <td className="tabular py-3 pr-3 text-right align-top font-mono text-[13px]">
          {formatMoney(row.poAmount)}
        </td>
        <td className="tabular py-3 pr-3 text-right align-top font-mono text-[13px]">
          {formatMoney(row.invoiceAmount)}
        </td>
        <td className="tabular py-3 pr-3 text-right align-top font-mono text-[13px]">
          {row.flaggedAmount ? formatMoney(row.flaggedAmount) : "—"}
        </td>
        <td className="py-3 text-right align-top">
          <span className={`inline-flex rounded-full px-2.5 py-1 text-[12px] ${badgeClass(row.status)}`}>
            {statusDisplay(row.status)}
          </span>
        </td>
      </tr>
      {open ? (
        <tr className="border-b border-stone bg-alabaster">
          <td colSpan={8} className="px-3 py-4">
            <RowBreakdown row={row} />
          </td>
        </tr>
      ) : null}
    </>
  );
}

function RowBreakdown({ row }: { row: LedgerRow }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <Breakdown
        title="Builder PO / VPO"
        lines={[
          ["Number", row.poNumber || "—"],
          ["Type", row.poType ? row.poType.toUpperCase() : "—"],
          ["Amount", formatMoney(row.poAmount)],
          ["Portal", row.onPortal == null ? "—" : row.onPortal ? "On portal" : "Missing on portal"],
        ]}
      />
      <Breakdown
        title="Accounting invoice"
        lines={[
          ["Invoice", row.invoiceNumber || "—"],
          ["Amount", formatMoney(row.invoiceAmount)],
          ["Date", row.invoiceDate || "—"],
          ["Stage", row.stage || "—"],
        ]}
      />
      <Breakdown
        title="Price book"
        lines={[
          ["Book amount", formatMoney(row.priceBookAmount)],
          ["Flagged", formatMoney(row.flaggedAmount || null)],
          ["Trade", row.trade || "—"],
        ]}
        note={row.reason}
      />
    </div>
  );
}

function Breakdown({
  title,
  lines,
  note,
}: {
  title: string;
  lines: [string, string][];
  note?: string;
}) {
  return (
    <div className="rounded-xl border border-stone bg-white p-4">
      <p className="text-[12px] font-medium tracking-[0.12em] text-slate">{title.toUpperCase()}</p>
      <dl className="mt-3 space-y-2">
        {lines.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-3 text-[13px]">
            <dt className="text-slate">{label}</dt>
            <dd className="tabular text-right font-mono">{value}</dd>
          </div>
        ))}
      </dl>
      {note ? <p className="mt-3 text-[13px] leading-5 text-slate">{note}</p> : null}
    </div>
  );
}

function Dropzone({
  title,
  hint,
  sampleName,
  sampleCsv,
  fileName,
  onFile,
}: {
  title: string;
  hint: string;
  sampleName: string;
  sampleCsv: string;
  fileName?: string;
  onFile: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const file = event.dataTransfer.files[0];
        if (file) onFile(file);
      }}
      className={`rounded-2xl border border-dashed p-5 ${over ? "border-pine bg-white" : "border-stone bg-white"}`}
    >
      <p className="text-[15px] font-medium">{title}</p>
      <p className="mt-1 text-[13px] text-slate">{hint}</p>
      <p className="mt-3 text-[13px] text-ink">{fileName ?? "Drop a CSV or browse"}</p>
      <div className="mt-4 flex flex-col items-start gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex h-9 items-center rounded-[10px] bg-pine px-3 text-[13px] font-medium text-white"
        >
          Choose file
        </button>
        <button
          type="button"
          onClick={() => downloadText(sampleName, sampleCsv)}
          className="text-[13px] text-pine underline underline-offset-4"
        >
          Download {sampleName}
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}
