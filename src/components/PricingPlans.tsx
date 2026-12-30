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

function PlanFace({
  item,
  tone,
}: {
  item: (typeof PLANS)[number];
  tone: "light" | "dark";
}) {
  return (
    <span className={`plan-face plan-face-${tone}`} aria-hidden={tone === "dark"}>
      <span className="flex items-center justify-between gap-3">
        <span className="font-display text-[22px] font-medium">{item.name}</span>
        <span className="plan-radio" aria-hidden="true">
          <span className="plan-radio-dot" />
        </span>
      </span>
      <span className="tabular mt-3 block font-mono text-[32px] tracking-[-0.04em]">{item.price}</span>
      <span className="plan-detail mt-2 block text-[14px] leading-6">{item.detail}</span>
      <span className="mt-5 block space-y-2 text-[14px]">
        {item.items.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </span>
    </span>
  );
}

export function PricingPlans() {
  const [selected, setSelected] = useState<(typeof PLANS)[number]["id"]>("pilot");
  const plan = PLANS.find((item) => item.id === selected) ?? PLANS[0];

  function move(delta: number) {
    const index = PLANS.findIndex((item) => item.id === selected);
    const next = PLANS[(index + delta + PLANS.length) % PLANS.length];
    setSelected(next.id);
    document.getElementById(`plan-${next.id}`)?.focus();
  }

  return (
    <div>
      <div
        className="mt-8 grid gap-4 md:grid-cols-3"
        role="radiogroup"
        aria-label="Pricing plans"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowDown") {
            event.preventDefault();
            move(1);
          }
          if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
            event.preventDefault();
            move(-1);
          }
        }}
      >
        {PLANS.map((item) => {
          const active = item.id === selected;
          return (
            <button
              key={item.id}
              id={`plan-${item.id}`}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={`${item.name}, ${item.price}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setSelected(item.id)}
              className="plan-card h-full rounded-2xl p-6 text-left"
              data-active={active}
            >
              <PlanFace item={item} tone="light" />
              <PlanFace item={item} tone="dark" />
            </button>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <a
          href={plan.href}
          className="btn obsidian inline-flex h-11 min-w-[16.75rem] items-center justify-center rounded-[10px] px-5 text-[15px] font-medium"
        >
          <span key={plan.action} className="plan-fade">
            {plan.action}
          </span>
        </a>
        <p className="text-sm text-slate">
          <span key={plan.name} className="plan-fade">
            Selected plan: {plan.name}
          </span>
        </p>
      </div>
    </div>
  );
}
