"use client";

import { FormEvent, useState } from "react";

const TRADES = ["HVAC", "Plumbing", "Framing", "Siding", "Multi-trade"];

export function PilotForm() {
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("saving");
    setMessage("");
    try {
      const response = await fetch("/api/pilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          company: data.get("company"),
          trade: data.get("trade"),
          monthlyPos: data.get("monthlyPos"),
          notes: data.get("notes"),
          website: data.get("website"),
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Could not save your request.");
      }
      form.reset();
      setStatus("done");
      setMessage("You're on the founding pilot list. We'll follow up with a sample reconciliation.");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Could not save your request.");
    }
  }

  return (
    <form onSubmit={onSubmit} className="hairline card-shadow rounded-2xl bg-white p-6 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm text-slate">
          Full name
          <input
            required
            name="name"
            maxLength={120}
            className="mt-1.5 h-11 w-full rounded-xl border border-stone bg-alabaster px-3 text-ink outline-none focus:border-pine"
          />
        </label>
        <label className="block text-sm text-slate">
          Work email
          <input
            required
            type="email"
            name="email"
            maxLength={160}
            className="mt-1.5 h-11 w-full rounded-xl border border-stone bg-alabaster px-3 text-ink outline-none focus:border-pine"
          />
        </label>
        <label className="block text-sm text-slate">
          Company
          <input
            required
            name="company"
            maxLength={160}
            className="mt-1.5 h-11 w-full rounded-xl border border-stone bg-alabaster px-3 text-ink outline-none focus:border-pine"
          />
        </label>
        <label className="block text-sm text-slate">
          Trade
          <select
            required
            name="trade"
            defaultValue="HVAC"
            className="mt-1.5 h-11 w-full rounded-xl border border-stone bg-alabaster px-3 text-ink outline-none focus:border-pine"
          >
            {TRADES.map((trade) => (
              <option key={trade}>{trade}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-slate sm:col-span-2">
          Monthly builder POs
          <input
            name="monthlyPos"
            maxLength={40}
            placeholder="e.g. 80–120"
            className="mt-1.5 h-11 w-full rounded-xl border border-stone bg-alabaster px-3 text-ink outline-none focus:border-pine"
          />
        </label>
        <label className="block text-sm text-slate sm:col-span-2">
          What should we catch first?
          <textarea
            name="notes"
            maxLength={800}
            rows={3}
            className="mt-1.5 w-full rounded-xl border border-stone bg-alabaster px-3 py-2 text-ink outline-none focus:border-pine"
          />
        </label>
        <input
          tabIndex={-1}
          autoComplete="off"
          name="website"
          className="hidden"
          aria-hidden="true"
        />
      </div>
      <button
        type="submit"
        disabled={status === "saving"}
        className="mt-5 inline-flex h-11 items-center rounded-[10px] bg-pine px-5 text-sm font-medium text-white hover:bg-[#0c3d2f] disabled:opacity-60"
      >
        {status === "saving" ? "Saving…" : "Join the Pilot"}
      </button>
      {message ? (
        <p className={`mt-3 text-sm ${status === "error" ? "text-rose-700" : "text-pine"}`}>{message}</p>
      ) : null}
    </form>
  );
}
