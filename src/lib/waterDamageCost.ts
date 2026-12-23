// Data for /estimation/water-damage — the first per-renovation cost page.
//
// Why a separate page: Google ranks one page per search, and "/estimation"
// talks about every kind of renovation at once. The search "coût réparation
// dégât d'eau Laval" currently returns mostly sites from France (Habitatpresto,
// Groupama, Crédit Agricole) priced in € and m², and no Laval contractor that
// publishes real numbers. This page answers it with the estimator's own price
// book, and puts the estimator on the page.
//
// Every dollar figure here is computed from the catalog at build time —
// `getLineItem` for the rate table, `calculateEstimate` for the worked
// examples — so the page can never disagree with what the estimator quotes.
// When the price book moves, this page moves with it. The QUANTITIES in the
// examples are typical job sizes, not a real job: change them here if they
// don't match what the crews see.
//
// Plain module (no "use client") so the server page can build the FAQPage
// schema from the same arrays the content component renders, as
// estimatorFaq.ts does for /estimation.

import { getLineItem } from "@/lib/estimator/catalog";
import { calculateEstimate } from "@/lib/estimator/calculate";
import type { ScopeLine } from "@/lib/estimator/types";
import type { Locale } from "@/i18n/translations";

export const WATER_DAMAGE_COST_PATH = "/estimation/water-damage";

/** Rates shown in the table, in the order a job happens. */
const RATE_CODES = [
  "RST-EMERG",
  "RST-EXTRACT",
  "RST-DEHUM",
  "RST-AIRMOVER",
  "RST-ANTIMIC",
  "RST-MONITOR",
  "DEM-DRYWALL",
  "DEM-CEILING",
  "DEM-LAM",
  "DW-INST-12",
  "DW-TAPE-L4",
  "PNT-WALL-2",
  "FLR-LAM-INST",
] as const;

const UNIT: Record<Locale, Record<string, string>> = {
  fr: { "sq ft": "pi²", day: "jour", call: "appel", visit: "visite", "linear ft": "pi lin." },
  en: { "sq ft": "sq ft", day: "day", call: "call", visit: "visit", "linear ft": "linear ft" },
};

export type RateRow = { code: string; label: string; rate: string };

function money(dollars: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", {
    style: "currency",
    currency: "CAD",
    minimumFractionDigits: Number.isInteger(dollars) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(dollars);
}

function roundTo50(cents: number): number {
  return Math.round(cents / 100 / 50) * 50;
}

export function waterDamageRates(locale: Locale): RateRow[] {
  return RATE_CODES.flatMap((code) => {
    const item = getLineItem(code);
    if (!item) return [];
    const unit = UNIT[locale][item.unit] ?? item.unit;
    return [
      {
        code,
        label: locale === "fr" ? item.nameFr : item.name,
        rate: `${money(item.salesRate, locale)} / ${unit}`,
      },
    ];
  });
}

type ExampleDef = {
  id: string;
  fr: { title: string; desc: string };
  en: { title: string; desc: string };
  scope: ScopeLine[];
};

const EXAMPLES: ExampleDef[] = [
  {
    id: "ceiling",
    fr: {
      title: "Plafond sous une salle de bain de condo",
      desc: "Environ 60 pi² de plafond mouillé. Inspection thermique, retrait du gypse touché, deux jours de séchage, gypse neuf, joints, apprêt et peinture du plafond entier.",
    },
    en: {
      title: "Ceiling under a condo bathroom",
      desc: "About 60 sq ft of wet ceiling. Thermal inspection, wet drywall removed, two days of drying, new drywall, taping, primer and the whole ceiling repainted.",
    },
    scope: [
      { itemCode: "GEN-MOBILIZE", quantity: 1 },
      { itemCode: "RST-THERMAL", quantity: 1 },
      { itemCode: "DEM-CEILING", quantity: 60 },
      { itemCode: "RST-ANTIMIC", quantity: 60 },
      { itemCode: "RST-DEHUM", quantity: 2 },
      { itemCode: "RST-AIRMOVER", quantity: 4 },
      { itemCode: "RST-MONITOR", quantity: 1 },
      { itemCode: "DW-INST-12", quantity: 60 },
      { itemCode: "DW-TAPE-L4", quantity: 60 },
      { itemCode: "PNT-PRIME-NEW", quantity: 60 },
      { itemCode: "PNT-CEIL-2", quantity: 120 },
      { itemCode: "GEN-DUMP-SM", quantity: 1 },
    ],
  },
  {
    id: "kitchen-floor",
    fr: {
      title: "Plancher de cuisine après une fuite de lave-vaisselle",
      desc: "Environ 150 pi² de vinyle. Extraction de l'eau, trois jours de séchage, retrait et repose du plancher et des plinthes. Le nouveau plancher que vous choisissez est en plus.",
    },
    en: {
      title: "Kitchen floor after a dishwasher leak",
      desc: "About 150 sq ft of vinyl plank. Water extracted, three days of drying, floor and baseboards removed and reinstalled. The new flooring you choose is extra.",
    },
    scope: [
      { itemCode: "GEN-MOBILIZE", quantity: 1 },
      { itemCode: "RST-EXTRACT", quantity: 150 },
      { itemCode: "DEM-LAM", quantity: 150 },
      { itemCode: "DEM-BASE", quantity: 40 },
      { itemCode: "RST-ANTIMIC", quantity: 150 },
      { itemCode: "RST-DEHUM", quantity: 3 },
      { itemCode: "RST-AIRMOVER", quantity: 6 },
      { itemCode: "RST-MONITOR", quantity: 1 },
      { itemCode: "RST-DOC", quantity: 1 },
      { itemCode: "FLR-LVP-INST", quantity: 150 },
      { itemCode: "TRIM-BASE-INST", quantity: 40 },
      { itemCode: "GEN-DUMP-SM", quantity: 1 },
    ],
  },
  {
    id: "basement",
    fr: {
      title: "Sous-sol fini inondé",
      desc: "Une pièce d'environ 300 pi² avec 2 pieds d'eau dans les murs. Extraction, coupe du gypse et de l'isolant au bas des murs, séchage, puis isolant, pare-vapeur, gypse, peinture et plancher flottant neufs. Le revêtement de plancher choisi est en plus.",
    },
    en: {
      title: "Flooded finished basement",
      desc: "One room of about 300 sq ft with 2 feet of water in the walls. Extraction, flood cut of drywall and insulation, drying, then new insulation, vapour barrier, drywall, paint and floating floor. The flooring you choose is extra.",
    },
    scope: [
      { itemCode: "GEN-MOBILIZE", quantity: 1 },
      { itemCode: "RST-EMERG", quantity: 1 },
      { itemCode: "RST-EXTRACT", quantity: 300 },
      { itemCode: "DEM-LAM", quantity: 300 },
      { itemCode: "DEM-BASE", quantity: 70 },
      { itemCode: "DEM-DRYWALL", quantity: 140 },
      { itemCode: "DEM-INSUL", quantity: 140 },
      { itemCode: "RST-ANTIMIC", quantity: 440 },
      { itemCode: "RST-DEHUM", quantity: 6 },
      { itemCode: "RST-AIRMOVER", quantity: 12 },
      { itemCode: "RST-MONITOR", quantity: 2 },
      { itemCode: "RST-DOC", quantity: 1 },
      { itemCode: "INS-BATT-R12", quantity: 140 },
      { itemCode: "INS-POLY", quantity: 140 },
      { itemCode: "DW-INST-12", quantity: 140 },
      { itemCode: "DW-TAPE-L4", quantity: 140 },
      { itemCode: "PNT-PRIME-NEW", quantity: 140 },
      { itemCode: "PNT-WALL-2", quantity: 560 },
      { itemCode: "FLR-UNDERLAY", quantity: 300 },
      { itemCode: "FLR-LAM-INST", quantity: 300 },
      { itemCode: "TRIM-BASE-INST", quantity: 70 },
      { itemCode: "GEN-DUMP-MD", quantity: 1 },
    ],
  },
];

export type ExampleRow = { id: string; title: string; desc: string; low: string; high: string };

/**
 * The same band the chat shows (calculate.ts: RANGE_PERCENT each side of the
 * computed subtotal), before taxes, rounded to the nearest $50 so it reads
 * as a range rather than a quote.
 */
export function waterDamageExamples(locale: Locale): ExampleRow[] {
  return EXAMPLES.map((ex) => {
    const result = calculateEstimate(ex.scope);
    return {
      id: ex.id,
      ...ex[locale],
      low: money(roundTo50(result.lowCents), locale),
      high: money(roundTo50(result.highCents), locale),
    };
  });
}

export type CostFaqItem = { q: string; a: string };

/** An example's range for a sentence, so the FAQ can't drift from the cards. */
function exampleRange(id: string, locale: Locale): string {
  const example = waterDamageExamples(locale).find((ex) => ex.id === id);
  if (!example) throw new Error(`Unknown water damage example: ${id}`);
  return `${example.low} ${locale === "fr" ? "à" : "to"} ${example.high}`;
}

export const waterDamageCostFaq: Record<Locale, CostFaqItem[]> = {
  fr: [
    {
      q: "Combien coûte la réparation d'un dégât d'eau à Laval?",
      a: `Ça dépend surtout de la surface mouillée et de ce qu'il faut ouvrir. Dans nos exemples, un plafond sous une salle de bain revient à environ ${exampleRange("ceiling", "fr")}, et une pièce de sous-sol fini inondée à environ ${exampleRange("basement", "fr")}, avant taxes. Les exemples ci-dessus sont calculés avec notre vraie liste de prix, et l'estimateur fait le même calcul pour votre cas.`,
    },
    {
      q: "Est-ce que mon assurance paie la réparation?",
      a: "Si le dégât est soudain et accidentel (tuyau qui cède, chauffe-eau qui coule), il est généralement couvert, moins votre franchise. Une infiltration lente ou un refoulement d'égout peuvent demander un avenant. Lisez votre contrat ou appelez votre assureur avant les travaux; nous documentons l'humidité et les photos pour votre réclamation.",
    },
    {
      q: "Pourquoi faut-il ouvrir les murs?",
      a: "L'eau monte dans le gypse et l'isolant derrière, où elle ne sèche pas seule. Couper le bas des murs permet de sécher la structure et d'éviter la moisissure, qui commence souvent en 24 à 48 heures.",
    },
    {
      q: "Combien de temps dure le séchage?",
      a: "Généralement deux à cinq jours avec des déshumidificateurs et des ventilateurs, contrôlés avec un détecteur d'humidité. On ne referme rien avant que les relevés soient bons.",
    },
    {
      q: "Dois-je laisser mon courriel pour avoir une estimation?",
      a: "Non. L'estimateur vous donne une fourchette détaillée sans courriel ni numéro. On vous demande vos coordonnées seulement si vous voulez qu'Artush vous rappelle.",
    },
  ],
  en: [
    {
      q: "How much does water damage repair cost in Laval?",
      a: `Mostly it depends on how much area got wet and what has to be opened up. In our examples, a ceiling under a bathroom comes to about ${exampleRange("ceiling", "en")}, and one flooded finished basement room to about ${exampleRange("basement", "en")}, before taxes. The examples above are calculated from our real price list, and the estimator does the same math for your case.`,
    },
    {
      q: "Does my insurance pay for the repair?",
      a: "If the damage is sudden and accidental (a burst pipe, a leaking water heater), it's usually covered, minus your deductible. A slow leak or a sewer backup may need an extra endorsement. Check your policy or call your insurer before work starts; we document moisture readings and photos for your claim.",
    },
    {
      q: "Why do the walls have to be opened?",
      a: "Water wicks up into the drywall and the insulation behind it, where it won't dry on its own. Cutting the bottom of the walls lets the structure dry and heads off mould, which often starts within 24 to 48 hours.",
    },
    {
      q: "How long does drying take?",
      a: "Usually two to five days with dehumidifiers and air movers, checked with a moisture meter. Nothing gets closed up until the readings are right.",
    },
    {
      q: "Do I have to leave my email to get an estimate?",
      a: "No. The estimator gives you a detailed range without an email or phone number. We only ask for your details if you want Artush to call you back.",
    },
  ],
};
