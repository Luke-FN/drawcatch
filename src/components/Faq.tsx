"use client";

import { useId, useState } from "react";

const ITEMS = [
  {
    q: "Which exports does DrawCatch use?",
    a: "Upload CSV exports of builder purchase orders and VPOs, plus your accounting invoices. A price book CSV is optional. After upload, you can map the columns if the headers do not match.",
  },
  {
    q: "Do I need to share a builder portal login?",
    a: "No. DrawCatch works from the CSV files you export. It does not ask for a SupplyPro, BuildBase, or Buildertrend login.",
  },
  {
    q: "What happens to the files I upload?",
    a: "The CSVs are read in your browser and are not saved to a server. Only the founding pilot signup details are stored.",
  },
  {
    q: "What does the free pilot check include?",
    a: "Pilot check is one free reconciliation on your live builder export. It includes sample or live CSVs, a lot-by-lot exception report, and a CSV mismatch export.",
  },
  {
    q: "What does DrawCatch flag?",
    a: "It flags an approved VPO or PO with no matching invoice, a PO and invoice whose amount differs from the price book, and accounting activity that has no matching approved PO on the builder portal.",
  },
  {
    q: "Which trades is it for?",
    a: "It is for production residential trade contractors, including electrical, HVAC, plumbing, framing, drywall, siding and exteriors, insulation, roofing, concrete and foundations, flooring, painting, cabinetry and millwork, and other residential trades.",
  },
];

export function Faq() {
  const baseId = useId();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="surface mt-8 overflow-hidden rounded-2xl">
      {ITEMS.map((item, index) => {
        const expanded = open === index;
        const panelId = `${baseId}-panel-${index}`;
        const buttonId = `${baseId}-button-${index}`;
        return (
          <div key={item.q} className={index === 0 ? "" : "border-t border-[rgba(15,23,42,0.08)]"}>
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => setOpen(expanded ? null : index)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End") {
                    event.preventDefault();
                    const last = ITEMS.length - 1;
                    const next =
                      event.key === "Home"
                        ? 0
                        : event.key === "End"
                          ? last
                          : event.key === "ArrowDown"
                            ? (index + 1) % ITEMS.length
                            : (index - 1 + ITEMS.length) % ITEMS.length;
                    document.getElementById(`${baseId}-button-${next}`)?.focus();
                  }
                }}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              >
                <span className="font-display text-[18px] font-medium text-ink">{item.q}</span>
                <span className="text-[13px] text-slate">{expanded ? "Hide" : "Show"}</span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              aria-hidden={!expanded}
              className="expand"
              data-open={expanded}
            >
              <div className="expand-inner">
                <p className="px-5 pb-5 text-[15px] leading-7 text-slate">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
