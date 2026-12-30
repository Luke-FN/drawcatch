export const RESIDENTIAL_TRADES = [
  "Electrical",
  "HVAC",
  "Plumbing",
  "Framing",
  "Drywall",
  "Siding & Exteriors",
  "Insulation",
  "Roofing",
  "Concrete & Foundations",
  "Flooring",
  "Painting",
  "Cabinetry & Millwork",
  "Other Residential Trade",
] as const;

export type ResidentialTrade = (typeof RESIDENTIAL_TRADES)[number];

export const RESIDENTIAL_TRADE_SET = new Set<string>(RESIDENTIAL_TRADES);
