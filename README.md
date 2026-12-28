# DrawCatch

Builder PO and VPO billing reconciliation for production residential trade contractors.

DrawCatch compares builder purchase orders and VPOs against accounting invoices and an optional price book, then flags unbilled work, price-book variances, and portal gaps.

## Pages

- `/` — marketing site, pricing, and founding pilot signup
- `/app` — live reconciliation workspace. Files stay in the browser.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Pilot signups are stored in Postgres when `DATABASE_URL` is set, and in local PGlite otherwise.

## Sample files

- `public/samples/drawcatch-sample-pos.csv`
- `public/samples/drawcatch-sample-invoices.csv`
- `public/samples/drawcatch-sample-pricebook.csv`

All builders, lots, and amounts in the sample data are fictional.
