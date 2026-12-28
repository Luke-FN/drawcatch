import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TRADES = new Set(["HVAC", "Plumbing", "Framing", "Siding", "Multi-trade"]);

function clip(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > 8000) {
    return NextResponse.json({ ok: false, error: "Request is too large." }, { status: 413 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Send a JSON signup." }, { status: 400 });
  }

  if (clip(body.website, 80)) {
    return NextResponse.json({ ok: true });
  }

  const name = clip(body.name, 120);
  const email = clip(body.email, 160).toLowerCase();
  const company = clip(body.company, 160);
  const trade = clip(body.trade, 40);
  const monthlyPos = clip(body.monthlyPos, 40);
  const notes = clip(body.notes, 800);

  if (!name || !company || !EMAIL.test(email) || !TRADES.has(trade)) {
    return NextResponse.json(
      { ok: false, error: "Enter a name, work email, company, and trade." },
      { status: 400 },
    );
  }

  await sql(
    `insert into pilot_signups (name, email, company, trade, monthly_pos, notes)
     values ($1, $2, $3, $4, $5, $6)`,
    [name, email, company, trade, monthlyPos || null, notes || null],
  );

  return NextResponse.json({ ok: true });
}
