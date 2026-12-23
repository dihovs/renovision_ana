// Shared types for the line-item estimator. The data itself lives in ./data,
// generated from the company's QuickBooks-style cost database. Only
// customer-facing sales rates are stored here — never internal costs or margins.

export type LaborClass =
  | "LAB-TECH"
  | "LAB-HELPER"
  | "LAB-FOREMAN"
  | "LAB-PAINTER"
  | "LAB-TILER"
  | "LAB-DRYWALL"
  | "LAB-CARPENTER"
  | "LAB-PM";

export type Unit =
  | "sq ft"
  | "linear ft"
  | "each"
  | "hour"
  | "day"
  | "job"
  | "room"
  | "load"
  | "trip"
  | "visit"
  | "call"
  | "report"
  | "allowance";

export type LineItem = {
  itemCode: string;
  category: string;
  subcategory: string;
  name: string;
  /**
   * **The same item, as a Québec estimator writes it on a devis.**
   *
   * The name is the only part of a priced line a client or an adjuster
   * actually reads — the code beside it is an internal handle — so a French
   * document that prints `Install 1/2 inch drywall` is an English document
   * with French headings. Under Bill 96 the French wording is the one that
   * has to exist, and register matters as much as accuracy: the reference
   * Xactimate output (`Docs/Estimator-Xactimate-Conventions.md` §2) writes
   * `E&R 1/2" placoplâtre résist. à l'eau, finition brute`, so these follow
   * the same trade vocabulary rather than a dictionary's.
   *
   * Beside `name`, never instead of it: the owner runs the app in English
   * and the catalog prompt in `catalog.ts` is written against these English
   * names. `lineItemName(code, locale)` is the one door a printed document
   * uses.
   */
  nameFr: string;
  unit: string;
  /** Customer-facing installed sell rate per unit, in CAD. */
  salesRate: number;
  laborHoursPerUnit: number;
  laborClass: string;
  taxable: boolean;
  keywords: string;
  exclusions: string | null;
};

/** One line Claude asks the backend to price: an item code + a quantity. */
export type ScopeLine = {
  itemCode: string;
  quantity: number;
};

/** A validated, priced line ready to show or store. */
export type EstimateLine = {
  itemCode: string;
  name: string;
  unit: string;
  quantity: number;
  /** salesRate in integer cents (decimal-safe). */
  unitRateCents: number;
  /** quantity × unitRate, in integer cents. */
  lineTotalCents: number;
  /** Estimated crew hours for this line (laborHoursPerUnit × quantity). Owner-side only. */
  laborHours: number;
  taxable: boolean;
  exclusions: string | null;
};

export type EstimateResult = {
  lines: EstimateLine[];
  /** Sum of all taxable line totals, integer cents. */
  taxableSubtotalCents: number;
  /** Sum of all non-taxable line totals, integer cents. */
  nonTaxableSubtotalCents: number;
  subtotalCents: number;
  gstCents: number;
  qstCents: number;
  totalCents: number;
  /** Sum of estimated crew hours across all lines. Owner-side only. */
  totalLaborHours: number;
  /**
   * Rough on-site duration in working days: totalLaborHours spread across a
   * standard crew and workday, with a delay buffer applied (see calculate.ts
   * for the constants — owner-confirmed 2026-07-24: 2-person crew, 8h/day,
   * +20% for typical real-world delays). Shown to both the owner and the
   * customer; always framed as approximate.
   */
  estimatedWorkDays: number;
  /** The band shown, pre-tax, integer cents. `expected` is always the subtotal,
   *  which a risk adjustment can leave off-centre (see risk.ts). */
  lowCents: number;
  expectedCents: number;
  highCents: number;
  /** Item codes Claude referenced that did not exist in the catalog. */
  unknownItemCodes: string[];
  /** Distinct exclusion notes gathered from the selected lines. */
  exclusions: string[];
};
