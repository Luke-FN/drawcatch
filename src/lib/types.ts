export type PoType = "po" | "vpo";

export type RowStatus =
  | "unbilled_vpo"
  | "unbilled_draw"
  | "price_book"
  | "portal_gap"
  | "matched";

export type FilterId =
  | "all"
  | "mismatches"
  | "unbilled_vpo"
  | "unbilled_draw"
  | "price_book"
  | "portal_gap"
  | "matched"
  | "open";

export type BuilderPo = {
  lot: string;
  address: string;
  community: string;
  builder: string;
  poNumber: string;
  poType: PoType;
  stage: string;
  trade: string;
  amount: number;
  portalStatus: "open" | "closed";
  onPortal: boolean;
};

export type Invoice = {
  invoiceNumber: string;
  lot: string;
  address: string;
  builder: string;
  poNumber: string;
  stage: string;
  trade: string;
  amount: number;
  invoiceDate: string;
};

export type PriceBookEntry = {
  builder: string;
  stage: string;
  trade: string;
  amount: number;
};

export type LedgerRow = {
  id: string;
  lot: string;
  address: string;
  community: string;
  builder: string;
  poNumber: string;
  poType: PoType | null;
  stage: string;
  trade: string;
  poAmount: number | null;
  invoiceNumber: string | null;
  invoiceAmount: number | null;
  invoiceDate: string | null;
  priceBookAmount: number | null;
  flaggedAmount: number;
  status: RowStatus;
  portalStatus: "open" | "closed" | null;
  onPortal: boolean | null;
  reason: string;
};

export type ReconciliationResult = {
  rows: LedgerRow[];
  recoverableLeak: number;
  builderPosChecked: number;
  invoicedTotal: number;
  flaggedLots: number;
};

export type ColumnMap = Record<string, string>;

export type DetectedMapping = {
  headers: string[];
  mapping: ColumnMap;
  fields: string[];
};
