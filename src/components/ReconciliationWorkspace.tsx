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
  if (status === "price_book") return "bg-[#fff7ed] text-[#b45309]";
  if (status === "matched") return "bg-[#f6f5f1] text-[#166534]";
  return "bg-[#fff7ed] text-[#b45309]";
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
  const [exportNotice, setExportNotice] = useState("");

  const result = useMemo(() => reconcile(pos, invoices, priceBook), [pos, invoices, priceBook]);
  const ledgerKey = `${filter}-${tradeFilter}-${query}-${usingSample ? "sample" : "upload"}-${result.rows.length}`;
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
    setExportNotice("");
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
    setExportNotice(`Mismatch report downloaded · ${rows.length} flagged rows`);
  }

  return (
    <div className="min-h-screen text-ink">
      <header className="border-b border-[rgba(15,23,42,0.08)] bg-[#f6f5f1]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between px-6 py-4">
          <Logo />
          <Link href="/" className="text-sm text-slate transition-colors duration-200 hover:text-ink">
            Back to site
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-6 py-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="font-display text-[34px] font-medium">PO & VPO reconciliation</h1>
            <p className="mt-1 text-[15px] text-slate">
              Upload builder and accounting CSVs. Files stay in this browser.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={loadSample}
              className="btn obsidian inline-flex h-10 items-center rounded-[10px] px-4 text-sm font-medium"
            >
              Load Sample Builder Data
            </button>
            <button
              type="button"
              onClick={exportMismatches}
              className="btn inline-flex h-10 items-center rounded-[10px] border border-[rgba(15,23,42,0.08)] bg-white px-4 text-sm font-medium text-ink shadow-[0_1px_1px_rgba(20,22,26,0.04)] hover:bg-[#f6f5f1]"
            >
              {exportNotice ? "Report downloaded" : "Export Mismatch Report (CSV)"}
            </button>
          </div>
        </div>
        <p className="mt-3 min-h-[20px] text-sm text-slate">
          {exportNotice || sampleNotice ? (
            <span className="confirm-in inline-block">{exportNotice || sampleNotice}</span>
          ) : (
            "\u00a0"
          )}
        </p>

        <section className="mt-6 grid gap-3 md:grid-cols-4">
          <Kpi label="RECOVERABLE LEAK" value={formatMoney(result.recoverableLeak)} featured />
          <Kpi label="BUILDER POS CHECKED" value={String(result.builderPosChecked)} />
          <Kpi label="INVOICED TOTAL" value={formatMoney(result.invoicedTotal)} />
          <Kpi label="FLAGGED LOTS" value={String(result.flaggedLots)} />
        </section>

        <section className="surface mt-6 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2 className="font-display text-[24px] font-medium">Lot-by-lot ledger</h2>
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
                className="field mt-1 h-10 w-full rounded-xl border border-[rgba(15,23,42,0.08)] bg-[#f6f5f1] px-3 text-sm text-ink outline-none focus:border-steel"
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
                className="field mt-1 h-10 w-full rounded-xl border border-[rgba(15,23,42,0.08)] bg-[#f6f5f1] px-3 text-sm text-ink outline-none focus:border-steel"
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
                  className={`pill rounded-full px-3 py-1.5 text-[13px] ${
                    active ? "obsidian" : "border border-[rgba(15,23,42,0.08)] bg-white text-slate hover:text-ink"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div key={`mobile-${ledgerKey}`} className="fade-swap mt-5 space-y-3 md:hidden">
            {visible.map((row) => {
              const open = expanded === row.id;
              return (
                <article key={row.id} className="rounded-xl border border-[rgba(15,23,42,0.08)] bg-white p-4 shadow-[0_1px_1px_rgba(20,22,26,0.04),0_8px_18px_-14px_rgba(20,22,26,0.16)] transition-colors duration-150 hover:bg-[#f6f5f1]/92">
                  <button type="button" onClick={() => setExpanded(open ? null : row.id)} className="w-full text-left">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="tabular font-mono text-[13px]">{row.lot}</p>
                        <p className="text-[13px]">{row.builder}</p>
                        <p className="text-[12px] text-slate">{row.address}</p>
                        {row.trade ? (
                          <p className="mt-1 inline-flex rounded-full bg-[#f6f5f1] px-2 py-0.5 text-[11px] text-slate">
                            {row.trade}
                          </p>
                        ) : null}
                      </div>
                      <span className="flex items-center gap-2">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[12px] ${badgeClass(row.status)}`}>
                          {statusDisplay(row.status)}
                        </span>
                        <Chevron open={open} />
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] text-slate">
                      {row.poNumber || "No PO"} · {row.stage}
                    </p>
                    <p className="tabular mt-1 font-mono text-[13px]">
                      Flagged {row.flaggedAmount ? formatMoney(row.flaggedAmount) : "—"}
                    </p>
                  </button>
                  <div className="expand" data-open={open}>
                    <div className="expand-inner">
                      <div className="pt-3">
                        <RowBreakdown row={row} />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
            {visible.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate">No rows match this filter.</p>
            ) : null}
          </div>
          <div key={`desktop-${ledgerKey}`} className="fade-swap mt-5 hidden overflow-x-auto md:block">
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

        <section className="surface mt-4 rounded-2xl">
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
            <span className="flex items-center gap-2 text-sm text-slate">
              {mappingOpen ? "Hide" : "Show"}
              <Chevron open={mappingOpen} />
            </span>
          </button>
          <div className="expand" data-open={mappingOpen}>
            <div className="expand-inner">
              <div className="grid gap-4 border-t border-zinc-200/80 px-5 py-4 lg:grid-cols-3">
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
                                className="field mt-1 h-9 w-full rounded-lg border border-[rgba(15,23,42,0.08)] bg-[#f6f5f1] px-2 text-[13px] text-ink"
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
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className="chevron mt-0.5 h-4 w-4 shrink-0 text-slate"
      data-open={open}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path d="M4 6.25 8 10.25 12 6.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Kpi({ label, value, featured = false }: { label: string; value: string; featured?: boolean }) {
  return (
    <article className={`surface-lift rounded-2xl p-5 ${featured ? "obsidian" : "surface"}`}>
      <p className={`text-[11px] font-medium tracking-[0.14em] ${featured ? "text-white/80" : "text-slate"}`}>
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
        className={`row-hover cursor-pointer border-b border-[rgba(15,23,42,0.08)] ${open ? "bg-[#f6f5f1]" : ""}`}
        onClick={onToggle}
      >
        <td className="py-3 pr-3 align-top">
          <div className="flex items-start gap-2">
            <Chevron open={open} />
            <div>
              <p className="tabular font-mono text-[13px]">{row.lot}</p>
              <p className="text-[12px] text-slate">{row.address}</p>
            </div>
          </div>
        </td>
        <td className="py-3 pr-3 align-top">
          <p className="text-[13px]">{row.builder}</p>
          <p className="text-[12px] text-slate">{row.community || "—"}</p>
        </td>
        <td className="tabular py-3 pr-3 align-top font-mono text-[13px]">{row.poNumber || "—"}</td>
        <td className="py-3 pr-3 align-top text-[13px]">
          <p>{row.stage}</p>
          {row.trade ? (
            <p className="mt-1 inline-flex rounded-full bg-[#f6f5f1] px-2 py-0.5 text-[11px] text-slate">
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
      <tr className="border-b border-[rgba(15,23,42,0.08)] bg-[#f8f7f3]">
        <td colSpan={8} className="p-0">
          <div className="expand" data-open={open}>
            <div className="expand-inner">
              <div className="px-3 py-4">
                <RowBreakdown row={row} />
              </div>
            </div>
          </div>
        </td>
      </tr>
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
    <div className="rounded-xl border border-[rgba(15,23,42,0.08)] bg-white p-4 shadow-[0_1px_1px_rgba(20,22,26,0.04)]">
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
      data-over={over}
      className="dropzone surface rounded-2xl border-dashed p-5"
    >
      <p className="text-[15px] font-medium">{title}</p>
      <p className="mt-1 text-[13px] text-slate">{hint}</p>
      <p className="mt-3 text-[13px] text-ink">{fileName ?? "Drop a CSV or browse"}</p>
      <div className="mt-4 flex flex-col items-start gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="btn obsidian inline-flex h-9 items-center rounded-[10px] px-3 text-[13px] font-medium"
        >
          Choose file
        </button>
        <button
          type="button"
          onClick={() => downloadText(sampleName, sampleCsv)}
          className="text-[13px] text-steel underline underline-offset-4 transition-opacity duration-200 hover:opacity-75"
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
