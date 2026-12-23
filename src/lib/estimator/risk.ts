import type { Locale } from "@/i18n/translations";

/**
 * How much a job's unknowns move the price range — owner's call, 2026-12-23:
 * a clear job should start a little lower, and a job that could hide surprises
 * should start higher, so the final price isn't a shock after the visit.
 *
 * The model never sees or sets a percentage. It only reports which of the fixed
 * factors below are still unresolved; whether a usable photo was sent is read
 * from the messages by the route. The same answers always give the same price.
 *
 * Scoring, in percent of the calculated price: start at BASE, add each factor's
 * weight, never go above MAX. With no photo and nothing else unresolved that is
 * 0, the ordinary range.
 */
const BASE_SHIFT = -5;
const MAX_SHIFT = 10;

type FactorDef = {
  weight: number;
  /** Finishes "we can't confirm yet: …" for the customer. */
  customer: Record<Locale, string>;
  /** For the owner's lead email. */
  owner: string;
  /** Tells the model when to report it. Null when the route detects it itself. */
  when: string | null;
};

const FACTORS = {
  fragile_cabinets: {
    weight: 10,
    customer: {
      en: "whether the cabinets or counters will come out without breaking",
      fr: "si les armoires ou les comptoirs s'enlèveront sans se briser",
    },
    owner: "Cabinets or counters must come out and could break",
    when: "existing cabinets, counters or a vanity must come out to be put back, and could break",
  },
  hidden_behind_cabinets: {
    weight: 10,
    customer: { en: "what is behind the cabinets", fr: "ce qui se trouve derrière les armoires" },
    owner: "Unknown condition behind the cabinets",
    when: "cabinets, a vanity or a tub will be removed and nobody knows the condition behind or under them",
  },
  subfloor_unknown: {
    weight: 10,
    customer: { en: "the condition of the subfloor", fr: "l'état du sous-plancher" },
    owner: "Unknown subfloor condition",
    when: "flooring or tile is being replaced and the customer doesn't know whether the subfloor is sound",
  },
  hidden_moisture: {
    weight: 10,
    customer: {
      en: "how far the water or mould has spread",
      fr: "jusqu'où l'eau ou la moisissure s'est étendue",
    },
    owner: "Water or mould may have spread further than seen",
    when: "there was water, or a musty smell, and how far it spread or how long it was wet is not known",
  },
  inside_walls_unknown: {
    weight: 10,
    customer: {
      en: "what is inside the walls or ceiling we would open",
      fr: "ce que cachent les murs ou le plafond à ouvrir",
    },
    owner: "Unknown wiring, plumbing or materials inside walls or ceiling (older building)",
    when: "walls or a ceiling will be opened in an older building (before 1990, or age unknown)",
  },
  size_uncertain: {
    weight: 10,
    customer: { en: "the exact measurements", fr: "les mesures exactes" },
    owner: "Measurements are a guess",
    when: "the size is vague, or you worked it out from a photo or the typical room sizes and the customer didn't confirm it; an approximate measurement such as 'about 5 by 8 feet' is fine and is not this",
  },
  no_photos: {
    weight: 5,
    customer: { en: "how it looks today, since we have no photo", fr: "l'état actuel des lieux, faute de photo" },
    owner: "No photo sent",
    when: null,
  },
} as const satisfies Record<string, FactorDef>;

export type RiskFactor = keyof typeof FACTORS;

const ALL_FACTORS = Object.keys(FACTORS) as RiskFactor[];

/** What the model may report; the photo factor is the route's to decide. */
export const MODEL_RISK_FACTORS = ALL_FACTORS.filter((f) => FACTORS[f].when !== null);

/** One line per factor, for the build_estimate tool description. */
export const RISK_FACTOR_GUIDE = MODEL_RISK_FACTORS.map(
  (f) => `${f}: ${FACTORS[f].when}`,
).join("; ");

export type RiskAssessment = { shiftPercent: number; factors: RiskFactor[] };

function knownFactors(input: unknown): RiskFactor[] {
  if (!Array.isArray(input)) return [];
  return ALL_FACTORS.filter((f) => input.includes(f));
}

/**
 * Score a job from what the model reported and whether a photo was sent.
 * No list at all means the model skipped the question, so the range stays
 * ordinary: a missing answer must never read as "no risk" and lower a price.
 */
export function assessRisk(reported: unknown, hasPhoto: boolean): RiskAssessment {
  if (!Array.isArray(reported)) return { shiftPercent: 0, factors: [] };
  const factors: RiskFactor[] = knownFactors(reported).filter((f) => f !== "no_photos");
  if (!hasPhoto) factors.push("no_photos");
  const score = factors.reduce((sum, f) => sum + FACTORS[f].weight, BASE_SHIFT);
  return { shiftPercent: Math.min(MAX_SHIFT, score), factors };
}

/** What we can't confirm yet, as one readable list. */
export function customerRiskReasons(factors: RiskFactor[], locale: Locale): string {
  return factors.map((f) => FACTORS[f].customer[locale]).join("; ");
}

/** Why the range sits where it does, or null for an ordinary one. */
export function customerRiskNote({ shiftPercent, factors }: RiskAssessment, locale: Locale): string | null {
  if (shiftPercent === 0) return null;
  const fr = locale === "fr";
  if (shiftPercent < 0) {
    return fr
      ? "Grâce à vos photos et à vos réponses claires, cette fourchette commence un peu plus bas."
      : "Your photos and clear answers let us start this range a little lower.";
  }
  const photo = factors.includes("no_photos");
  const reasons = customerRiskReasons(factors, locale);
  return fr
    ? `Cette fourchette commence un peu plus haut, car nous ne pouvons pas encore confirmer : ${reasons}. Si vous pouvez nous en dire plus${photo ? " ou ajouter une photo" : ""}, nous la mettrons à jour.`
    : `This range starts a little higher because we can't confirm yet: ${reasons}. If you can tell us more${photo ? " or add a photo" : ""}, we'll update it.`;
}

/**
 * The owner's line for the lead email. The assessment comes back through the
 * browser, so it is read as a claim: known factors only, and a bounded number.
 */
export function ownerRiskNote(input: unknown): string | null {
  if (!input || typeof input !== "object") return null;
  const { shiftPercent, factors } = input as Record<string, unknown>;
  if (typeof shiftPercent !== "number" || !Number.isFinite(shiftPercent)) return null;
  const shift = Math.round(Math.max(BASE_SHIFT, Math.min(MAX_SHIFT, shiftPercent)));
  const labels = knownFactors(factors).map((f) => FACTORS[f].owner);
  const move =
    shift === 0
      ? "Ordinary range, centred on the calculated price"
      : `Range moved ${shift > 0 ? "up" : "down"} ${Math.abs(shift)}% from the calculated price`;
  return `${move}. Still unknown: ${labels.length ? labels.join("; ") : "nothing flagged"}.`;
}
