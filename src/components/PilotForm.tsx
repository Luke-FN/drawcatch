"use client";

import { FormEvent, useState } from "react";
import { RESIDENTIAL_TRADES } from "@/lib/trades";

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
    <form onSubmit={onSubmit} className="surface rounded-2xl p-6 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm text-slate" htmlFor="pilot-name">
          Full name
          <input
            id="pilot-name"
            required
            name="name"
            maxLength={120}
            className="field mt-1.5 h-11 w-full rounded-xl border border-[rgba(15,23,42,0.08)] bg-[#f6f5f1] px-3 text-ink outline-none focus:border-steel"
          />
        </label>
        <label className="block text-sm text-slate" htmlFor="pilot-email">
          Work email
          <input
            id="pilot-email"
            required
            type="email"
            name="email"
            maxLength={160}
            className="field mt-1.5 h-11 w-full rounded-xl border border-[rgba(15,23,42,0.08)] bg-[#f6f5f1] px-3 text-ink outline-none focus:border-steel"
          />
        </label>
        <label className="block text-sm text-slate" htmlFor="pilot-company">
          Company
          <input
            id="pilot-company"
            required
            name="company"
            maxLength={160}
            className="field mt-1.5 h-11 w-full rounded-xl border border-[rgba(15,23,42,0.08)] bg-[#f6f5f1] px-3 text-ink outline-none focus:border-steel"
          />
        </label>
        <label className="block text-sm text-slate" htmlFor="pilot-trade">
          Trade
          <select
            id="pilot-trade"
            required
            name="trade"
            defaultValue="Electrical"
            className="field mt-1.5 h-11 w-full rounded-xl border border-[rgba(15,23,42,0.08)] bg-[#f6f5f1] px-3 text-ink outline-none focus:border-steel"
          >
            {RESIDENTIAL_TRADES.map((trade) => (
              <option key={trade}>{trade}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-slate sm:col-span-2" htmlFor="pilot-monthly">
          Monthly builder POs
          <input
            id="pilot-monthly"
            name="monthlyPos"
            maxLength={40}
            placeholder="e.g. 80–120"
            className="field mt-1.5 h-11 w-full rounded-xl border border-[rgba(15,23,42,0.08)] bg-[#f6f5f1] px-3 text-ink outline-none focus:border-steel"
          />
        </label>
        <label className="block text-sm text-slate sm:col-span-2" htmlFor="pilot-notes">
          What should we catch first?
          <textarea
            id="pilot-notes"
            name="notes"
            maxLength={800}
            rows={3}
            className="field mt-1.5 w-full rounded-xl border border-[rgba(15,23,42,0.08)] bg-[#f6f5f1] px-3 py-2 text-ink outline-none focus:border-steel"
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
        className="btn obsidian mt-5 inline-flex h-11 items-center rounded-[10px] px-5 text-sm font-medium disabled:opacity-60"
      >
        {status === "saving" ? "Saving…" : status === "done" ? "Request saved" : "Join the Pilot"}
      </button>
      {message ? (
        <p
          className={`confirm-in mt-3 rounded-xl px-3 py-2 text-sm ${
            status === "error" ? "bg-rose-50 text-rose-700" : "bg-[#f6f5f1] text-ink"
          }`}
        >
          {message}
        </p>
      ) : null}
    </form>
  );
}
