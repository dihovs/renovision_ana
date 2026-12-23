import type { Locale } from "@/i18n/translations";
import { calculateEstimate, calculateTax } from "./calculate";
import { lineItemName, unitLabel } from "./catalog";
import { exclusionNote } from "./exclusionsFr";
import { customerRiskReasons } from "./risk";
import type { SignedEstimate } from "./breakdownToken";

/**
 * The line by line estimate a customer gets for leaving an email (owner's call,
 * 2026-12-23): the price range stays free in the chat, the detail comes by
 * email, and it is an estimate, never a quote. No price is held or promised
 * without a visit.
 *
 * Three choices keep it consistent with the range they already saw:
 * - Whole dollars. Cents would claim a precision an online estimate lacks. The
 *   column is summed from the rounded amounts, so it adds up on paper.
 * - What moved the range (risk.ts) is a line of its own. Leaving it out would
 *   end the page near the bottom of a raised range, and the final price would
 *   then come as a bad surprise.
 * - The last figure before taxes is therefore the middle of their range.
 *
 * Crew hours stay out: they are the owner's planning figures.
 */

export type BreakdownLine = { name: string; quantity: string; amount: string; note: string | null };

export type CustomerBreakdown = {
  low: string;
  high: string;
  scopeSummary: string;
  lines: BreakdownLine[];
  subtotal: string;
  /** What we can't confirm yet, or the reduction for a clear job. */
  adjustment: { label: string; amount: string; note: string } | null;
  beforeTax: string;
  gst: string;
  qst: string;
  total: string;
  workDays: number;
};

/** "3 529 $" in French, "$3,529" in English. */
function dollars(cents: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

const wholeDollar = (cents: number) => Math.round(cents / 100) * 100;

/** Units counted in ones, which need a plural. The rest are measurements. */
const COUNTED: Record<Locale, Record<string, [one: string, many: string]>> = {
  en: {
    hour: ["hour", "hours"],
    day: ["day", "days"],
    room: ["room", "rooms"],
    load: ["load", "loads"],
    trip: ["trip", "trips"],
    visit: ["visit", "visits"],
    call: ["call", "calls"],
    report: ["report", "reports"],
  },
  fr: {
    hour: ["heure", "heures"],
    day: ["jour", "jours"],
    room: ["pièce", "pièces"],
    load: ["voyage", "voyages"],
    trip: ["déplacement", "déplacements"],
    visit: ["visite", "visites"],
    call: ["appel", "appels"],
    report: ["rapport", "rapports"],
  },
};

const LUMP: Record<Locale, Record<string, string>> = {
  en: { job: "lump sum", allowance: "allowance" },
  fr: { job: "forfait", allowance: "provision" },
};

export function quantityLabel(quantity: number, unit: string, locale: Locale): string {
  const amount = new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", {
    maximumFractionDigits: 1,
  }).format(quantity);

  const lump = LUMP[locale][unit];
  if (lump) return quantity === 1 ? lump : `${amount} × ${lump}`;
  const counted = COUNTED[locale][unit];
  // French is singular below 2 ("1,5 jour"), English only at exactly 1.
  if (counted) return `${amount} ${counted[(locale === "fr" ? quantity < 2 : quantity === 1) ? 0 : 1]}`;
  if (unit === "each") return locale === "fr" ? `Qté : ${amount}` : `Qty: ${amount}`;
  return `${amount} ${unitLabel(unit, locale)}`;
}

export function buildCustomerBreakdown(estimate: SignedEstimate, locale: Locale): CustomerBreakdown | null {
  const { shiftPercent, factors } = estimate.risk;
  const result = calculateEstimate(estimate.scope, shiftPercent);
  if (result.lines.length === 0) return null;

  const subtotalCents = result.lines.reduce((sum, l) => sum + wholeDollar(l.lineTotalCents), 0);
  const adjustmentCents = wholeDollar((subtotalCents * shiftPercent) / 100);
  const beforeTaxCents = subtotalCents + adjustmentCents;
  const tax = calculateTax(beforeTaxCents - result.nonTaxableSubtotalCents);
  const gstCents = wholeDollar(tax.gstCents);
  const qstCents = wholeDollar(tax.qstCents);

  const fr = locale === "fr";
  const adjustment =
    adjustmentCents === 0
      ? null
      : {
          amount: `${adjustmentCents > 0 ? "+" : ""}${dollars(adjustmentCents, locale)}`,
          ...(adjustmentCents > 0
            ? {
                label: fr ? "Provision pour les imprévus" : "Allowance for unknowns",
                note: `${fr ? "Ce que nous ne pouvons pas encore confirmer : " : "What we can't confirm yet: "}${customerRiskReasons(factors, locale)}.`,
              }
            : {
                label: fr ? "Réduction, projet bien décrit" : "Reduction for a clear project",
                note: fr
                  ? "Grâce à vos photos et à vos réponses claires."
                  : "Thanks to your photos and clear answers.",
              }),
        };

  return {
    // The same figures the chat showed, not a new range around the rounded lines.
    low: dollars(result.lowCents, locale),
    high: dollars(result.highCents, locale),
    scopeSummary: estimate.scopeSummary,
    lines: result.lines.map((l) => ({
      name: lineItemName(l.itemCode, locale, l.name),
      quantity: quantityLabel(l.quantity, l.unit, locale),
      amount: dollars(wholeDollar(l.lineTotalCents), locale),
      note: exclusionNote(l.exclusions, locale),
    })),
    subtotal: dollars(subtotalCents, locale),
    adjustment,
    beforeTax: dollars(beforeTaxCents, locale),
    gst: dollars(gstCents, locale),
    qst: dollars(qstCents, locale),
    total: dollars(beforeTaxCents + gstCents + qstCents, locale),
    workDays: result.estimatedWorkDays,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * The detail as one block of email HTML: the range, the "not a quote" notice,
 * the lines and the total. Used by the breakdown email, and by the visit
 * confirmation so that someone who books gets no less than someone who doesn't.
 */
export function renderBreakdownHtml(b: CustomerBreakdown, locale: Locale): string {
  const fr = locale === "fr";
  const t = fr
    ? {
        badge: "Estimation, et non une soumission finale",
        to: "à",
        beforeTaxes: "avant taxes",
        notice:
          "Si vous avez tout décrit et que nous ne trouvons aucun problème caché sur place, votre prix final devrait s'en rapprocher. Nous confirmons le prix après une visite gratuite, avant le début des travaux.",
        project: "Votre projet",
        item: "Travaux",
        amount: "Montant estimé",
        subtotal: "Sous-total",
        beforeTax: "Total estimé avant taxes",
        middle: "le milieu de votre fourchette",
        gst: "TPS (5 %)",
        qst: "TVQ (9,975 %)",
        total: "Total estimé avec taxes",
        covers:
          "Ces prix couvrent notre main-d'œuvre et la pose. Les matériaux de finition que vous choisissez, comme la céramique, le plancher et les appareils, ne sont pas inclus, sauf si une ligne indique le contraire.",
        days: (d: number) =>
          `Durée approximative : environ ${d} jour${d > 1 ? "s" : ""} ouvrable${d > 1 ? "s" : ""}. Elle peut changer une fois les travaux commencés.`,
      }
    : {
        badge: "An estimate, not a final quote",
        to: "to",
        beforeTaxes: "before taxes",
        notice:
          "If you've described everything and we find no hidden problems on site, your final price should be close to this. We confirm the price after a free visit, before any work starts.",
        project: "Your project",
        item: "Work",
        amount: "Estimated amount",
        subtotal: "Subtotal",
        beforeTax: "Estimated total before taxes",
        middle: "the middle of your range",
        gst: "GST (5%)",
        qst: "QST (9.975%)",
        total: "Estimated total with taxes",
        covers:
          "These prices cover our labour and installation. The finish materials you choose, such as tile, flooring and fixtures, are not included unless a line says so.",
        days: (d: number) =>
          `Approximate duration: about ${d} working day${d > 1 ? "s" : ""}. It can change once work starts.`,
      };

  const small = "color:#777;font-size:12px;line-height:1.4;";
  const row = (label: string, amount: string, note: string | null, strong = false) => {
    const weight = strong ? "font-weight:bold;color:#1f4677;" : "";
    return `<tr>
      <td style="padding:8px 12px 8px 0;border-bottom:1px solid #eef1f5;vertical-align:top;${weight}">${escapeHtml(label)}${note ? `<div style="${small}font-weight:normal;">${escapeHtml(note)}</div>` : ""}</td>
      <td style="padding:8px 0;border-bottom:1px solid #eef1f5;vertical-align:top;text-align:right;white-space:nowrap;${weight}">${escapeHtml(amount)}</td>
    </tr>`;
  };

  const lines = b.lines
    .map((l) => row(l.name, l.amount, [l.quantity, l.note].filter(Boolean).join(" · ")))
    .join("");

  return `
    <div style="background:#eaf1fb;border-radius:10px;padding:16px 18px;margin:18px 0;">
      <div style="font-size:12px;font-weight:bold;color:#8a5a00;">${t.badge}</div>
      <div style="font-size:24px;font-weight:bold;color:#1f4677;margin:4px 0 2px;">${escapeHtml(b.low)} ${t.to} ${escapeHtml(b.high)}</div>
      <div style="${small}">${t.beforeTaxes}</div>
      <div style="font-size:13px;line-height:1.5;margin-top:8px;">${t.notice}</div>
    </div>
    ${b.scopeSummary ? `<p style="margin:0 0 14px;"><strong>${t.project}</strong><br>${escapeHtml(b.scopeSummary)}</p>` : ""}
    <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr>
        <td style="padding:0 12px 6px 0;border-bottom:2px solid #2b5c9e;${small}">${t.item}</td>
        <td style="padding:0 0 6px;border-bottom:2px solid #2b5c9e;text-align:right;${small}">${t.amount}</td>
      </tr>
      ${lines}
      ${b.adjustment ? row(t.subtotal, b.subtotal, null) + row(b.adjustment.label, b.adjustment.amount, b.adjustment.note) : ""}
      ${row(t.beforeTax, b.beforeTax, t.middle, true)}
      ${row(t.gst, b.gst, null)}
      ${row(t.qst, b.qst, null)}
      ${row(t.total, b.total, null, true)}
    </table>
    <p style="${small}margin:12px 0 0;">${t.covers}</p>
    ${b.workDays > 0 ? `<p style="${small}margin:6px 0 0;">${t.days(b.workDays)}</p>` : ""}`;
}
