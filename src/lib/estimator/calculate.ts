import { getLineItem } from "./catalog";
import type { EstimateLine, EstimateResult, ScopeLine } from "./types";

// Quebec sales taxes. GST and QST are each computed on the pre-tax subtotal
// (Quebec has not charged QST-on-GST since 2013), each rounded independently
// to the nearest cent — the standard Revenu Québec convention.
const GST_RATE = 0.05;
const QST_RATE = 0.09975;

// All money is handled in integer cents to avoid floating-point drift. A sell
// rate like 9.95 is stored as a JS number in the catalog; we convert once, at
// the boundary, with rounding — never accumulate in floating point.
function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

/**
 * The preliminary band, in percent each side of its centre. The centre is the
 * computed subtotal unless a job's risk moves it (see risk.ts). Owner's call, 2026-12-23: the earlier
 * -15% / +25% band read as too wide, and it should be equal on both sides.
 *
 * The band is presentation, not accuracy: concealed conditions, exact finishes
 * and site access can still move the final price outside it, so the wording
 * around the range must keep saying the price is confirmed after a visit.
 *
 * This is the only number to change. The chat, the lead emails and the water
 * damage cost page (examples and FAQ) all follow it.
 */
export const RANGE_PERCENT = 10;

/**
 * Duration assumptions, owner-confirmed 2026-07-24 (Artush): typical crew is
 * 2 people, standard 8-hour workday. A flat +20% buffer is applied because
 * delays (concealed conditions, material lead times, access) are common in
 * this work — the buffer is baked into the hours before converting to days,
 * not shown as a separate line, so the customer just sees one honest number.
 */
const CREW_SIZE = 2;
const HOURS_PER_DAY = 8;
const DELAY_BUFFER = 1.2;

/**
 * Price a set of scope lines against the real catalog. The model supplies item
 * codes and quantities; every price, tax and total is computed here — the model
 * never sees a rate or produces a dollar figure. Unknown codes are collected
 * and skipped, not guessed at.
 *
 * `shiftPercent` (from risk.ts) moves only the range shown to the customer. The
 * subtotal, taxes and total stay the calculated price.
 */
export function calculateEstimate(scope: ScopeLine[], shiftPercent = 0): EstimateResult {
  const lines: EstimateLine[] = [];
  const unknownItemCodes: string[] = [];
  const exclusionSet = new Set<string>();

  let taxableSubtotalCents = 0;
  let nonTaxableSubtotalCents = 0;
  let totalLaborHours = 0;

  for (const entry of scope) {
    const item = getLineItem(entry.itemCode);
    if (!item) {
      unknownItemCodes.push(entry.itemCode);
      continue;
    }

    const quantity = Number.isFinite(entry.quantity) && entry.quantity > 0 ? entry.quantity : 0;
    if (quantity === 0) continue;

    const unitRateCents = toCents(item.salesRate);
    const lineTotalCents = Math.round(unitRateCents * quantity);
    const laborHours = Math.round(item.laborHoursPerUnit * quantity * 100) / 100;

    if (item.taxable) {
      taxableSubtotalCents += lineTotalCents;
    } else {
      nonTaxableSubtotalCents += lineTotalCents;
    }
    totalLaborHours += laborHours;

    if (item.exclusions) exclusionSet.add(item.exclusions);

    lines.push({
      itemCode: item.itemCode,
      name: item.name,
      unit: item.unit,
      quantity,
      unitRateCents,
      lineTotalCents,
      laborHours,
      taxable: item.taxable,
      exclusions: item.exclusions,
    });
  }

  const subtotalCents = taxableSubtotalCents + nonTaxableSubtotalCents;
  const gstCents = Math.round(taxableSubtotalCents * GST_RATE);
  const qstCents = Math.round(taxableSubtotalCents * QST_RATE);
  const totalCents = subtotalCents + gstCents + qstCents;

  // Whole percents multiplied before dividing, so the cents stay exact.
  const centre = subtotalCents * (100 + shiftPercent);

  const bufferedHours = totalLaborHours * DELAY_BUFFER;
  const estimatedWorkDays =
    bufferedHours > 0 ? Math.max(1, Math.ceil(bufferedHours / (CREW_SIZE * HOURS_PER_DAY))) : 0;

  return {
    lines,
    taxableSubtotalCents,
    nonTaxableSubtotalCents,
    subtotalCents,
    gstCents,
    qstCents,
    totalCents,
    totalLaborHours: Math.round(totalLaborHours * 10) / 10,
    estimatedWorkDays,
    lowCents: Math.round((centre * (100 - RANGE_PERCENT)) / 10_000),
    expectedCents: subtotalCents,
    highCents: Math.round((centre * (100 + RANGE_PERCENT)) / 10_000),
    unknownItemCodes,
    exclusions: [...exclusionSet],
  };
}

// Handyman jobs are simple hourly work, priced straight from the widget's own
// calculator rather than the renovation catalog above: a flat rate with a
// minimum call-out, taxed the same way as any other taxable labour. Materials
// are billed separately at cost and deliberately never enter this figure.
const HANDYMAN_HOURLY_RATE_CENTS = 8000; // $80/hour
const HANDYMAN_MINIMUM_HOURS = 2;

export type HandymanEstimate = {
  billedHours: number;
  labourCents: number;
  gstCents: number;
  qstCents: number;
  totalCents: number;
};

export function calculateHandymanEstimate(hours: number): HandymanEstimate {
  const safeHours = Number.isFinite(hours) && hours > 0 ? hours : 0;
  const billedHours = Math.max(safeHours, HANDYMAN_MINIMUM_HOURS);
  const labourCents = Math.round(billedHours * HANDYMAN_HOURLY_RATE_CENTS);
  const { gstCents, qstCents, totalCents } = calculateTax(labourCents);
  return { billedHours, labourCents, gstCents, qstCents, totalCents };
}

/** GST + QST on an already-taxable subtotal (e.g. labour, or labour + trip fee). */
export function calculateTax(taxableCents: number): { gstCents: number; qstCents: number; totalCents: number } {
  const gstCents = Math.round(taxableCents * GST_RATE);
  const qstCents = Math.round(taxableCents * QST_RATE);
  return { gstCents, qstCents, totalCents: taxableCents + gstCents + qstCents };
}

const CAD = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
});

const CAD_PRECISE = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Whole-dollar formatting for the customer-facing range. */
export function formatCents(cents: number): string {
  return CAD.format(cents / 100);
}

/** Cent-precise formatting for internal / lead-email breakdowns. */
export function formatCentsPrecise(cents: number): string {
  return CAD_PRECISE.format(cents / 100);
}
