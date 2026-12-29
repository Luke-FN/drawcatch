"use client";

import { useState } from "react";

const PLANS = [
  {
    id: "pilot",
    name: "Pilot check",
    price: "$0",
    detail: "One free reconciliation on your live builder export.",
    items: ["Sample or live CSVs", "Lot-by-lot exception report", "CSV mismatch export"],
    action: "Start the free pilot check",
    href: "#pilot",
  },
  {
    id: "standard",
    name: "Standard",
    price: "$199/mo",
    detail: "For a single production trade division.",
    items: ["Unlimited reconciliations", "Price-book variance checks", "Founding support"],
    action: "Join the pilot for Standard",
    href: "#pilot",
  },
  {
    id: "multi",
    name: "Multi-Division",
    price: "$299/mo",
    detail: "Electrical, HVAC, plumbing, framing, drywall, siding, roofing, and insulation in one workspace.",
    items: ["All Standard features", "Division-level totals", "Shared mismatch exports"],
    action: "Join the pilot for Multi-Division",
    href: "#pilot",
  },
] as const;

export function PricingPlans() {
  const [selected, setSelected] = useState<(typeof PLANS)[number]["id"]>("pilot");
  const plan = PLANS.find((item) => item.id === selected) ?? PLANS[0];

  return (
    <div>
      <div className="mt-8 grid gap-4 md:grid-cols-3" role="radiogroup" aria-label="Pricing plans">
        {PLANS.map((item) => {
          const active = item.id === selected;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setSelected(item.id)}
              className={`surface-lift h-full rounded-2xl p-6 text-left ${
                active ? "obsidian" : "surface"
              }`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className={`font-display text-[22px] font-medium ${active ? "text-white" : "text-ink"}`}>
                  {item.name}
                </span>
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full border ${
                    active ? "border-white bg-white" : "border-[rgba(15,23,42,0.2)] bg-white"
                  }`}
                  aria-hidden="true"
                >
                  {active ? <span className="h-2.5 w-2.5 rounded-full bg-[#14161a]" /> : null}
                </span>
              </span>
              <span className="tabular mt-3 block font-mono text-[32px] tracking-[-0.04em]">{item.price}</span>
              <span className={`mt-2 block text-[14px] leading-6 ${active ? "text-white/75" : "text-slate"}`}>
                {item.detail}
              </span>
              <span className={`mt-5 block space-y-2 text-[14px] ${active ? "text-white" : "text-ink"}`}>
                {item.items.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <a href={plan.href} className="btn obsidian inline-flex h-11 items-center rounded-[10px] px-5 text-[15px] font-medium">
          {plan.action}
        </a>
        <p className="text-sm text-slate">Selected plan: {plan.name}</p>
      </div>
    </div>
  );
}
