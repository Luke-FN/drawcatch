import Link from "next/link";
import { PilotForm } from "@/components/PilotForm";
import { SiteHeader } from "@/components/SiteHeader";
import { formatMoney, formatMoneyCompact } from "@/lib/money";
import { reconcile, statusDisplay } from "@/lib/reconcile";
import { SAMPLE_INVOICES, SAMPLE_POS, SAMPLE_PREVIEW_ROWS, SAMPLE_PRICE_BOOK } from "@/lib/sample-data";

const SAMPLE_RESULT = reconcile(SAMPLE_POS, SAMPLE_INVOICES, SAMPLE_PRICE_BOOK);
const SAMPLE_EXCEPTIONS = SAMPLE_RESULT.rows.filter((row) => row.status !== "matched");

const STEPS = [
  {
    n: "01",
    title: "Export builder POs and VPOs",
    body: "Download the approved purchase orders and VPOs from SupplyPro, BuildBase, or Buildertrend. DrawCatch never asks for a portal login.",
  },
  {
    n: "02",
    title: "Drop in accounting invoices",
    body: "Upload the QuickBooks or Knowify invoice CSV. Optional price-book rows catch silent underbilling even when the PO and invoice match.",
  },
  {
    n: "03",
    title: "Work the lot-by-lot report",
    body: "See unbilled VPOs, unpaid draws, price-book variances, and portal gaps in one ledger, then export the mismatch report.",
  },
];

const PLANS = [
  {
    name: "Pilot check",
    price: "$0",
    detail: "One free reconciliation on your live builder export.",
    items: ["Sample or live CSVs", "Lot-by-lot exception report", "CSV mismatch export"],
  },
  {
    name: "Standard",
    price: "$199/mo",
    detail: "For a single production trade division.",
    items: ["Unlimited reconciliations", "Price-book variance checks", "Founding support"],
    featured: true,
  },
  {
    name: "Multi-Division",
    price: "$299/mo",
    detail: "Electrical, HVAC, plumbing, framing, drywall, siding, roofing, and insulation in one workspace.",
    items: ["All Standard features", "Division-level totals", "Shared mismatch exports"],
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen text-ink">
      <SiteHeader />

      <section className="canvas">
        <div className="mx-auto grid max-w-[1180px] items-center gap-12 px-6 py-16 lg:grid-cols-[1.28fr_0.82fr] lg:py-20">
          <div>
            <p className="text-[12px] font-medium tracking-[0.18em] text-pine">
              FOR PRODUCTION TRADE CONTRACTORS
            </p>
            <h1 className="mt-5 text-[40px] leading-[1.05] font-semibold tracking-[-0.045em] sm:text-[52px] xl:text-[56px]">
              Never leave an approved
              <br />
              builder PO unbilled.
            </h1>
            <p className="mt-5 max-w-[46ch] text-[18px] leading-8 text-slate">
              Reconcile builder purchase orders and VPOs against your accounting invoices in
              seconds—without sharing a portal login.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Link
                href="/app"
                className="btn inline-flex h-11 items-center rounded-[10px] bg-pine px-5 text-[15px] font-medium text-white hover:bg-[#0c3d2f]"
              >
                Try the Live Tool
              </Link>
              <a href="#pilot" className="text-[15px] font-medium text-ink underline underline-offset-4 transition-colors duration-200 hover:text-pine">
                Join the Pilot
              </a>
            </div>
            <p className="mt-5 text-[14px] text-slate">
              Works with SupplyPro, BuildBase, Buildertrend, QuickBooks, and Knowify.
            </p>
            <p className="mt-2 max-w-[52ch] text-[14px] text-slate">
              Built for electrical, HVAC, plumbing, framing, drywall, siding, roofing, insulation, and
              other residential trades.
            </p>
          </div>

          <aside className="surface rounded-2xl p-6">
            <div className="flex items-center justify-between text-[12px] font-medium tracking-[0.16em] text-slate">
              <span>EXAMPLE DATA</span>
              <span className="tabular font-mono text-[13px] tracking-normal text-ink">
                {formatMoneyCompact(SAMPLE_RESULT.recoverableLeak)}
              </span>
            </div>
            <div className="mt-5 divide-y divide-stone">
              {SAMPLE_PREVIEW_ROWS.map((row) => (
                <div key={row.lot} className="flex items-start justify-between gap-4 py-4">
                  <div>
                    <p className="tabular font-mono text-[13px] text-ink">{row.lot}</p>
                    <p className="mt-1 text-[13px] text-slate">
                      {row.builder} · {row.community}
                    </p>
                    <p className="text-[13px] text-slate">{row.address}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[12px] text-[#be123c]">{row.status}</p>
                    <p className="tabular mt-1 font-mono text-[14px] text-ink">
                      {formatMoneyCompact(row.amount)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[13px] text-slate">
              Sample preview · {SAMPLE_RESULT.flaggedLots} exceptions flagged across{" "}
              {SAMPLE_RESULT.builderPosChecked} builder POs
            </p>
          </aside>
        </div>
      </section>

      <section id="how-it-works" className="band">
        <div className="mx-auto max-w-[1180px] px-6 py-16">
        <p className="text-[12px] font-medium tracking-[0.18em] text-pine">HOW IT WORKS</p>
        <h2 className="mt-3 text-[32px] font-semibold tracking-[-0.04em]">
          From builder paperwork to a lot-by-lot report.
        </h2>
        <p className="mt-3 max-w-[62ch] text-[16px] leading-7 text-slate">
          Use the same lot-by-lot check for electrical, HVAC, plumbing, framing, drywall, siding,
          roofing, and insulation draws.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((step) => (
            <article key={step.n} className="surface rounded-2xl p-6">
              <p className="tabular font-mono text-[13px] text-pine">{step.n}</p>
              <h3 className="mt-4 text-[18px] font-semibold tracking-[-0.03em]">{step.title}</h3>
              <p className="mt-2 text-[14px] leading-6 text-slate">{step.body}</p>
            </article>
          ))}
        </div>
        </div>
      </section>

      <section id="sample-report" className="bg-white">
        <div className="mx-auto max-w-[1180px] px-6 py-16">
          <p className="text-[12px] font-medium tracking-[0.18em] text-pine">SAMPLE REPORT</p>
          <h2 className="mt-3 text-[32px] font-semibold tracking-[-0.04em]">
            {SAMPLE_RESULT.flaggedLots} exceptions. {formatMoneyCompact(SAMPLE_RESULT.recoverableLeak)}{" "}
            still sitting on the table.
          </h2>
          <p className="mt-3 max-w-[60ch] text-[16px] leading-7 text-slate">
            Fictional production data covering electrical, HVAC, plumbing, framing, drywall, siding,
            and roofing for Cedarline Homes, Northridge Builders, Oakcrest Residential, Alderbrook
            Developments, and Maplewood Homes. Open the live tool to expand each lot.
          </p>
          <div className="surface mt-8 overflow-x-auto rounded-2xl">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead className="bg-[#f5f6f2] text-[11px] tracking-[0.12em] text-slate">
                <tr>
                  <th className="px-4 py-3 font-medium">LOT</th>
                  <th className="px-4 py-3 font-medium">BUILDER</th>
                  <th className="px-4 py-3 font-medium">FINDING</th>
                  <th className="px-4 py-3 text-right font-medium">FLAGGED</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_EXCEPTIONS.map((row) => (
                  <tr key={row.id} className="row-hover border-t border-zinc-200/80">
                    <td className="tabular whitespace-nowrap px-4 py-3 font-mono">{row.lot}</td>
                    <td className="px-4 py-3">{row.builder}</td>
                    <td className="px-4 py-3 text-[#be123c]">{statusDisplay(row.status)}</td>
                    <td className="tabular whitespace-nowrap px-4 py-3 text-right font-mono">
                      {formatMoney(row.flaggedAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Link
            href="/app"
            className="btn mt-6 inline-flex h-11 items-center rounded-[10px] bg-pine px-5 text-[15px] font-medium text-white hover:bg-[#0c3d2f]"
          >
            Open the sample ledger
          </Link>
        </div>
      </section>

      <section id="pricing" className="canvas">
        <div className="mx-auto max-w-[1180px] px-6 py-16">
        <p className="text-[12px] font-medium tracking-[0.18em] text-pine">PRICING</p>
        <h2 className="mt-3 text-[32px] font-semibold tracking-[-0.04em]">
          Start with a free pilot check.
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {PLANS.map((plan) => (
            <article
              key={plan.name}
              className={`rounded-2xl p-6 ${plan.featured ? "bg-pine text-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-14px_rgba(15,23,42,0.09)]" : "surface"}`}
            >
              <p className={`text-[13px] ${plan.featured ? "text-white/80" : "text-slate"}`}>{plan.name}</p>
              <p className="tabular mt-3 font-mono text-[32px] tracking-[-0.04em]">{plan.price}</p>
              <p className={`mt-2 text-[14px] leading-6 ${plan.featured ? "text-white/80" : "text-slate"}`}>
                {plan.detail}
              </p>
              <ul className={`mt-5 space-y-2 text-[14px] ${plan.featured ? "text-white" : "text-ink"}`}>
                {plan.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        </div>
      </section>

      <section id="pilot" className="bg-pine-deep text-white">
        <div className="mx-auto grid max-w-[1180px] gap-10 px-6 py-16 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-[12px] font-medium tracking-[0.18em] text-[#b7d2c6]">FOUNDING PILOT</p>
            <h2 className="mt-3 text-[32px] font-semibold tracking-[-0.04em]">
              Join the pilot and run a free check.
            </h2>
            <p className="mt-3 max-w-[42ch] text-[16px] leading-7 text-white/75">
              Tell us the trade and builder mix. We will confirm as soon as your request is saved.
            </p>
          </div>
          <PilotForm />
        </div>
      </section>

      <footer className="bg-pine-deep">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3 border-t border-white/10 px-6 py-8 text-[13px] text-white/70">
          <p>DrawCatch · fictional sample data only</p>
          <Link href="/app" className="text-white underline underline-offset-4 transition-opacity duration-200 hover:opacity-80">
            Live tool
          </Link>
        </div>
      </footer>
    </div>
  );
}
