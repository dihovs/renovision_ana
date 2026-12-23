// Data for /estimation/renovation-prices — usual price ranges for common jobs.
//
// One page that puts a range on each kind of job, next to the per-renovation
// page for water damage (waterDamageCost.ts). Same discipline as that file:
// every dollar figure is computed from the estimator's price book at build
// time, so the page can never disagree with what the estimator quotes. The
// QUANTITIES are typical sizes, not real jobs: change them here if they don't
// match what the crews see.
//
// Materials: the owner wants every price to say whether they are included
// (2026-12-23). The price book has one rate per item and no material/labour
// split, so each job lists its materials here. MATERIALS is the single place to
// settle the ones the price book does not answer.
//
// Plain module (no "use client") so the server page can build its FAQPage
// schema from the arrays the content component renders.

import { calculateEstimate, calculateHandymanEstimate } from "@/lib/estimator/calculate";
import type { ScopeLine } from "@/lib/estimator/types";
import type { Locale } from "@/i18n/translations";
import { waterDamageExamples } from "@/lib/waterDamageCost";

export const RENOVATION_PRICES_PATH = "/estimation/renovation-prices";

/**
 * included — in the price.
 * client   — bought by the customer, on top of the price.
 * confirm  — the price book doesn't say. Must be settled by the owner before
 *            this page goes live; it renders as "to be confirmed".
 */
export type MaterialStatus = "included" | "client" | "confirm";

/**
 * Where each answer comes from:
 *  - drywall and paint: the ceiling page already tells customers these rates
 *    are "our labour and materials" (CeilingWaterDamageContent.tsx).
 *  - tile, fixtures, flooring, countertop: excluded in the price book, or
 *    client-supplied by rule in aiRules.ts.
 *  - confirm: neither the price book nor the rules say.
 */
const MATERIALS = {
  drywall: { status: "included", fr: "gypse, vis et composé à joints", en: "drywall, screws and joint compound" },
  paint: { status: "included", fr: "apprêt et peinture", en: "primer and paint" },
  finish: { status: "confirm", fr: "vernis standard", en: "standard floor finish" },
  framing: { status: "confirm", fr: "bois de structure, isolant et pare-vapeur", en: "framing lumber, insulation and vapour barrier" },
  trim: { status: "confirm", fr: "plinthes", en: "baseboards" },
  door: { status: "confirm", fr: "porte intérieure", en: "interior door" },
  tileSetting: {
    status: "confirm",
    fr: "panneaux de ciment, membranes, mortier et coulis",
    en: "cement board, membranes, mortar and grout",
  },
  underlay: { status: "confirm", fr: "sous-couche et moulures de transition", en: "underlay and transition strips" },
  fan: { status: "confirm", fr: "ventilateur de salle de bain", en: "bathroom fan" },
  hood: { status: "confirm", fr: "hotte", en: "range hood" },
  tile: { status: "client", fr: "céramique", en: "tile" },
  bathFixtures: {
    status: "client",
    fr: "baignoire, toilette, vanité, robinets et accessoires",
    en: "bathtub, toilet, vanity, faucets and accessories",
  },
  flooring: { status: "client", fr: "revêtement de plancher", en: "the flooring itself" },
  kitchen: {
    status: "client",
    fr: "armoires, comptoir, évier et électroménagers",
    en: "cabinets, countertop, sink and appliances",
  },
} as const satisfies Record<string, { status: MaterialStatus; fr: string; en: string }>;

type MaterialId = keyof typeof MATERIALS;

type JobCopy = { title: string; size: string; work: string; excluded: string };

type JobDef = {
  id: string;
  href: string;
  fr: JobCopy;
  en: JobCopy;
  materials: MaterialId[];
  scope: ScopeLine[];
};

/** Materials for the water damage examples, whose scopes live in waterDamageCost.ts. */
const WATER_DAMAGE_MATERIALS: Record<string, MaterialId[]> = {
  ceiling: ["drywall", "paint"],
  "kitchen-floor": ["trim", "flooring"],
  basement: ["drywall", "paint", "framing", "trim", "underlay", "flooring"],
};

const BASEMENT_SQ_FT = 600;

const JOBS: JobDef[] = [
  {
    id: "bathroom",
    href: "/services/kitchen-bath",
    fr: {
      title: "Refaire une petite salle de bain au complet",
      size: "5 × 8 pi, avec baignoire, toilette et vanité",
      work: "Démolition jusqu'à la structure, gypse hydrofuge neuf, contour de baignoire imperméabilisé et carrelé, plancher de céramique, pose de la baignoire, de la toilette et de la vanité, raccords de plomberie, ventilateur, peinture, débris et nettoyage.",
      excluded: "Déplacer la plomberie, douche en verre sur mesure, plancher chauffant, réparation de la structure ou de la moisissure.",
    },
    en: {
      title: "Redo a small bathroom completely",
      size: "5 × 8 ft, with a bathtub, toilet and vanity",
      work: "Demolition down to the studs, new moisture-resistant drywall, waterproofed and tiled tub surround, tile floor, bathtub, toilet and vanity installed, plumbing connections, fan, paint, debris and cleanup.",
      excluded: "Moving the plumbing, custom glass shower, heated floor, repairs to framing or mould.",
    },
    materials: ["drywall", "paint", "tileSetting", "fan", "tile", "bathFixtures"],
    scope: [
      { itemCode: "GEN-MOBILIZE", quantity: 1 },
      { itemCode: "GEN-SITE-PREP-SM", quantity: 1 },
      { itemCode: "GEN-DELIVERY", quantity: 1 },
      { itemCode: "DEM-VANITY", quantity: 1 },
      { itemCode: "DEM-TOILET", quantity: 1 },
      { itemCode: "DEM-TUB", quantity: 1 },
      { itemCode: "DEM-TILE-FLR", quantity: 30 },
      { itemCode: "DEM-TILE-WALL", quantity: 65 },
      { itemCode: "DEM-DRYWALL", quantity: 110 },
      { itemCode: "DEM-CEILING", quantity: 40 },
      { itemCode: "GEN-DUMP-MD", quantity: 1 },
      { itemCode: "DW-MR", quantity: 150 },
      { itemCode: "DW-CEMENT", quantity: 65 },
      { itemCode: "DW-TAPE-L4", quantity: 150 },
      { itemCode: "PNT-PRIME-NEW", quantity: 150 },
      { itemCode: "PNT-WALL-2", quantity: 110 },
      { itemCode: "PNT-CEIL-2", quantity: 40 },
      { itemCode: "TILE-WP-WALL", quantity: 65 },
      { itemCode: "TILE-WALL-STD", quantity: 65 },
      { itemCode: "TILE-MEM-FLR", quantity: 30 },
      { itemCode: "TILE-FLR-STD", quantity: 30 },
      { itemCode: "TILE-GROUT", quantity: 95 },
      { itemCode: "TILE-SILICONE", quantity: 30 },
      { itemCode: "BATH-TUB-INST", quantity: 1 },
      { itemCode: "BATH-TOILET-INST", quantity: 1 },
      { itemCode: "BATH-VANITY-INST", quantity: 1 },
      { itemCode: "BATH-MIRROR", quantity: 1 },
      { itemCode: "BATH-ACC", quantity: 3 },
      { itemCode: "BATH-CURTAIN", quantity: 1 },
      { itemCode: "SUB-PLUM-CONN", quantity: 1 },
      { itemCode: "SUB-ELEC-FAN", quantity: 1 },
      { itemCode: "GEN-FINAL-CLEAN", quantity: 1 },
    ],
  },
  {
    id: "basement",
    href: "/services/basements",
    fr: {
      title: "Finir un sous-sol",
      size: "600 pi², une grande pièce et une chambre",
      work: "Murs en 2 × 4, isolant et pare-vapeur, gypse aux murs et au plafond, joints, peinture, 10 prises électriques, sous-couche et pose du plancher flottant, plinthes, deux portes, débris et nettoyage.",
      excluded: "Salle de bain, luminaires, chauffage, fenêtres, imperméabilisation, nivellement du béton et permis de la ville.",
    },
    en: {
      title: "Finish a basement",
      size: "600 sq ft, one large room and one bedroom",
      work: "2 × 4 walls, insulation and vapour barrier, drywall on walls and ceiling, taping, paint, 10 electrical outlets, underlay and floating floor installed, baseboards, two doors, debris and cleanup.",
      excluded: "Bathroom, lighting, heating, windows, waterproofing, levelling the concrete and the city permit.",
    },
    materials: ["drywall", "paint", "framing", "trim", "door", "underlay", "flooring"],
    scope: [
      { itemCode: "GEN-MOBILIZE", quantity: 1 },
      { itemCode: "GEN-SITE-PREP-MD", quantity: 1 },
      { itemCode: "GEN-DELIVERY", quantity: 1 },
      { itemCode: "FRM-WALL-2X4", quantity: 122 },
      { itemCode: "INS-BATT-R12", quantity: 800 },
      { itemCode: "INS-POLY", quantity: 800 },
      { itemCode: "DW-INST-12", quantity: 1750 },
      { itemCode: "DW-TAPE-L4", quantity: 1750 },
      { itemCode: "PNT-PRIME-NEW", quantity: 1750 },
      { itemCode: "PNT-WALL-2", quantity: 1150 },
      { itemCode: "PNT-CEIL-2", quantity: 600 },
      { itemCode: "SUB-ELEC-OUT", quantity: 10 },
      { itemCode: "FLR-UNDERLAY", quantity: 600 },
      { itemCode: "FLR-LAM-INST", quantity: 600 },
      { itemCode: "TRIM-BASE-INST", quantity: 140 },
      { itemCode: "PNT-TRIM-LF", quantity: 140 },
      { itemCode: "DOOR-PREHUNG", quantity: 2 },
      { itemCode: "PNT-DOOR", quantity: 2 },
      { itemCode: "GEN-DUMP-MD", quantity: 1 },
      { itemCode: "GEN-FINAL-CLEAN", quantity: 1 },
    ],
  },
  {
    id: "kitchen",
    href: "/services/kitchen-bath",
    fr: {
      title: "Installer une nouvelle cuisine",
      size: "10 × 10 pi, 15 pi d'armoires basses et 12 pi d'armoires hautes",
      work: "Retrait des armoires et du comptoir, assemblage et pose de 10 armoires, comptoir stratifié, évier et hotte posés, dosseret de 30 pi², deux prises, 4 heures de plombier, retouches de gypse, peinture, débris et nettoyage.",
      excluded: "Plancher (voir plus bas), déplacer la plomberie ou les murs, comptoir de pierre, conduit de hotte extérieur.",
    },
    en: {
      title: "Install a new kitchen",
      size: "10 × 10 ft, 15 ft of base and 12 ft of wall cabinets",
      work: "Old cabinets and countertop removed, 10 cabinets assembled and installed, laminate countertop, sink and range hood installed, 30 sq ft of backsplash, two outlets, 4 plumber hours, drywall touch-ups, paint, debris and cleanup.",
      excluded: "Flooring (see below), moving plumbing or walls, stone countertops, outside duct for the hood.",
    },
    materials: ["drywall", "paint", "tileSetting", "hood", "tile", "kitchen"],
    scope: [
      { itemCode: "GEN-MOBILIZE", quantity: 1 },
      { itemCode: "GEN-SITE-PREP-MD", quantity: 1 },
      { itemCode: "DEM-CAB-LF", quantity: 27 },
      { itemCode: "DEM-COUNTER", quantity: 15 },
      { itemCode: "CAB-ASSEMBLY", quantity: 10 },
      { itemCode: "CAB-INST-BASE", quantity: 15 },
      { itemCode: "CAB-INST-WALL", quantity: 12 },
      { itemCode: "COUNTER-LAM", quantity: 15 },
      { itemCode: "KITCH-SINK", quantity: 1 },
      { itemCode: "KITCH-HOOD", quantity: 1 },
      { itemCode: "TILE-WALL-STD", quantity: 30 },
      { itemCode: "TILE-GROUT", quantity: 30 },
      { itemCode: "SUB-PLUM-HR", quantity: 4 },
      { itemCode: "SUB-ELEC-OUT", quantity: 2 },
      { itemCode: "DW-PATCH-MD", quantity: 2 },
      { itemCode: "PNT-WALL-2", quantity: 200 },
      { itemCode: "PNT-CEIL-2", quantity: 100 },
      { itemCode: "GEN-DUMP-MD", quantity: 1 },
      { itemCode: "GEN-FINAL-CLEAN", quantity: 1 },
    ],
  },
  {
    id: "floating-floor",
    href: "/services/flooring",
    fr: {
      title: "Remplacer un plancher flottant",
      size: "200 pi², un salon",
      work: "Retrait de l'ancien plancher flottant et des plinthes, sous-couche, pose du nouveau plancher stratifié, plinthes, calfeutrage, deux transitions et débris.",
      excluded: "Nivellement ou réparation du sous-plancher, retrait de céramique ou de bois franc, meubles à déplacer.",
    },
    en: {
      title: "Replace a floating floor",
      size: "200 sq ft, a living room",
      work: "Old floating floor and baseboards removed, underlay, new laminate floor installed, baseboards, caulking, two transitions and debris.",
      excluded: "Levelling or repairing the subfloor, removing tile or hardwood, moving furniture.",
    },
    materials: ["trim", "underlay", "flooring"],
    scope: [
      { itemCode: "GEN-MOBILIZE", quantity: 1 },
      { itemCode: "DEM-LAM", quantity: 200 },
      { itemCode: "DEM-BASE", quantity: 60 },
      { itemCode: "FLR-UNDERLAY", quantity: 200 },
      { itemCode: "FLR-LAM-INST", quantity: 200 },
      { itemCode: "TRIM-BASE-INST", quantity: 60 },
      { itemCode: "TRIM-CAULK", quantity: 60 },
      { itemCode: "FLR-TRANS", quantity: 2 },
      { itemCode: "GEN-DUMP-SM", quantity: 1 },
    ],
  },
  {
    id: "hardwood",
    href: "/services/flooring",
    fr: {
      title: "Sabler et vernir un plancher de bois franc",
      size: "300 pi²",
      work: "Sablage et vernissage du plancher en place.",
      excluded: "Teinture foncée, planches à remplacer, vernis spécialisés, escaliers et meubles à déplacer.",
    },
    en: {
      title: "Sand and refinish a hardwood floor",
      size: "300 sq ft",
      work: "The existing floor sanded and refinished in place.",
      excluded: "Deep stains, replacing boards, specialty finishes, stairs and moving furniture.",
    },
    materials: ["finish"],
    scope: [
      { itemCode: "GEN-MOBILIZE", quantity: 1 },
      { itemCode: "FLR-REFINISH", quantity: 300 },
    ],
  },
  {
    id: "paint-bedroom",
    href: "/services/painting",
    fr: {
      title: "Peindre une chambre",
      size: "10 × 12 pi, plafond de 8 pi",
      work: "Protection des planchers, petites réparations aux murs, deux couches aux murs et au plafond, plinthes, cadres et une porte.",
      excluded: "Couleurs foncées, réparations importantes et intérieur des garde-robes.",
    },
    en: {
      title: "Paint a bedroom",
      size: "10 × 12 ft, 8 ft ceiling",
      work: "Floors protected, minor wall prep, two coats on walls and ceiling, baseboards, trim and one door.",
      excluded: "Dark colours, major repairs and closet interiors.",
    },
    materials: ["paint"],
    scope: [
      { itemCode: "GEN-MOBILIZE", quantity: 1 },
      { itemCode: "GEN-SITE-PREP-SM", quantity: 1 },
      { itemCode: "PNT-PREP-MIN", quantity: 315 },
      { itemCode: "PNT-WALL-2", quantity: 315 },
      { itemCode: "PNT-CEIL-2", quantity: 120 },
      { itemCode: "PNT-TRIM-LF", quantity: 60 },
      { itemCode: "PNT-DOOR", quantity: 1 },
    ],
  },
  {
    id: "paint-condo",
    href: "/services/painting",
    fr: {
      title: "Peindre un condo de deux chambres",
      size: "Environ 800 pi², murs et plafonds",
      work: "Protection des planchers, petites réparations, deux couches sur environ 1 500 pi² de murs et 800 pi² de plafonds, nettoyage final.",
      excluded: "Portes, plinthes, garde-robes, couleurs foncées et réparations importantes.",
    },
    en: {
      title: "Paint a two-bedroom condo",
      size: "About 800 sq ft, walls and ceilings",
      work: "Floors protected, minor wall prep, two coats on about 1,500 sq ft of walls and 800 sq ft of ceilings, final cleanup.",
      excluded: "Doors, baseboards, closets, dark colours and major repairs.",
    },
    materials: ["paint"],
    scope: [
      { itemCode: "GEN-MOBILIZE", quantity: 1 },
      { itemCode: "GEN-SITE-PREP-MD", quantity: 1 },
      { itemCode: "PNT-PREP-MIN", quantity: 1500 },
      { itemCode: "PNT-WALL-2", quantity: 1500 },
      { itemCode: "PNT-CEIL-2", quantity: 800 },
      { itemCode: "GEN-FINAL-CLEAN", quantity: 1 },
    ],
  },
  {
    id: "drywall-room",
    href: "/services/drywall",
    fr: {
      title: "Refaire le gypse d'une chambre",
      size: "10 × 12 pi, murs et plafond",
      work: "Retrait du vieux gypse, gypse neuf aux murs et au plafond, joints, apprêt et deux couches de peinture, plinthes retirées puis remplacées, débris.",
      excluded: "Isolant, électricité, amiante ou moisissure trouvés derrière les murs.",
    },
    en: {
      title: "Replace the drywall in a bedroom",
      size: "10 × 12 ft, walls and ceiling",
      work: "Old drywall removed, new drywall on walls and ceiling, taping, primer and two coats of paint, baseboards removed and replaced, debris.",
      excluded: "Insulation, electrical work, asbestos or mould found behind the walls.",
    },
    materials: ["drywall", "paint", "trim"],
    scope: [
      { itemCode: "GEN-MOBILIZE", quantity: 1 },
      { itemCode: "GEN-SITE-PREP-SM", quantity: 1 },
      { itemCode: "DEM-BASE", quantity: 44 },
      { itemCode: "DEM-DRYWALL", quantity: 315 },
      { itemCode: "DEM-CEILING", quantity: 120 },
      { itemCode: "DW-INST-12", quantity: 435 },
      { itemCode: "DW-TAPE-L4", quantity: 435 },
      { itemCode: "PNT-PRIME-NEW", quantity: 435 },
      { itemCode: "PNT-WALL-2", quantity: 315 },
      { itemCode: "PNT-CEIL-2", quantity: 120 },
      { itemCode: "TRIM-BASE-INST", quantity: 44 },
      { itemCode: "GEN-DUMP-SM", quantity: 1 },
    ],
  },
];

export type JobMaterials = Record<MaterialStatus, string[]>;

export type PriceRow = JobCopy & {
  id: string;
  href: string;
  low: string;
  high: string;
  materials: JobMaterials;
};

export type WaterDamageRow = {
  id: string;
  title: string;
  low: string;
  high: string;
  materials: JobMaterials;
};

function money(dollars: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }).format(dollars);
}

/** Nearest $50, as on the water damage page: a range, not a quote. */
function roundTo50(cents: number): number {
  return Math.round(cents / 100 / 50) * 50;
}

function materialsFor(ids: readonly MaterialId[], locale: Locale): JobMaterials {
  const lists: JobMaterials = { included: [], client: [], confirm: [] };
  for (const id of ids) lists[MATERIALS[id].status].push(MATERIALS[id][locale]);
  return lists;
}

/** Low and high in whole dollars. Throws on a code the price book doesn't have. */
function jobRange(job: JobDef): { low: number; high: number } {
  const result = calculateEstimate(job.scope);
  if (result.unknownItemCodes.length > 0) {
    throw new Error(`${job.id}: not in the price book: ${result.unknownItemCodes.join(", ")}`);
  }
  return { low: roundTo50(result.lowCents), high: roundTo50(result.highCents) };
}

/**
 * The ordinary range the chat shows, before taxes, with no risk adjustment:
 * an example has no unknowns to report (see estimator/risk.ts).
 */
export function renovationPrices(locale: Locale): PriceRow[] {
  return JOBS.map((job) => {
    const { low, high } = jobRange(job);
    return {
      id: job.id,
      href: job.href,
      ...job[locale],
      low: money(low, locale),
      high: money(high, locale),
      materials: materialsFor(job.materials, locale),
    };
  });
}

export function waterDamagePrices(locale: Locale): WaterDamageRow[] {
  return waterDamageExamples(locale).map(({ id, title, low, high }) => {
    const ids = WATER_DAMAGE_MATERIALS[id];
    if (!ids) throw new Error(`No materials listed for water damage example: ${id}`);
    return { id, title, low, high, materials: materialsFor(ids, locale) };
  });
}

/** Small repairs: the flat rate and minimum the handyman calculator charges. */
export function smallRepairRate(locale: Locale): { hourly: string; minimum: string } {
  const minimum = calculateHandymanEstimate(0);
  return {
    hourly: money(minimum.labourCents / minimum.billedHours / 100, locale),
    minimum: money(minimum.labourCents / 100, locale),
  };
}

export type PriceFaqItem = { q: string; a: string };

/** Built from the same rows as the page, so an answer can't quote a stale price. */
export function renovationPricesFaq(locale: Locale): PriceFaqItem[] {
  const rows = new Map(renovationPrices(locale).map((row) => [row.id, row]));
  const range = (id: string) => {
    const row = rows.get(id);
    if (!row) throw new Error(`Unknown job: ${id}`);
    return `${row.low} ${locale === "fr" ? "à" : "to"} ${row.high}`;
  };
  const basement = jobRange(JOBS.find((job) => job.id === "basement")!);
  const perSqFt = [basement.low, basement.high].map((total) => money(Math.round(total / BASEMENT_SQ_FT), locale));
  const repair = smallRepairRate(locale);

  if (locale === "fr") {
    return [
      {
        q: "Combien coûte la rénovation d'une petite salle de bain à Laval?",
        a: `Pour une salle de bain de 5 × 8 pi refaite au complet, notre fourchette est de ${range("bathroom")}, avant taxes. La céramique, la baignoire, la toilette, la vanité et la robinetterie que vous choisissez s'ajoutent à ce prix.`,
      },
      {
        q: "Combien coûte la finition d'un sous-sol au pied carré?",
        a: `Notre exemple de 600 pi² revient à ${range("basement")}, soit environ ${perSqFt[0]} à ${perSqFt[1]} le pied carré, avant taxes. Le revêtement de plancher s'ajoute, et une salle de bain au sous-sol est un projet à part.`,
      },
      {
        q: "Les matériaux sont-ils inclus?",
        a: "Ça dépend du projet, et c'est écrit sous chaque prix. Le gypse, le composé à joints et la peinture sont dans nos prix. La céramique, les appareils de salle de bain, les armoires et le revêtement de plancher sont à votre goût et à votre budget, donc vous les achetez en plus.",
      },
      {
        q: "Les taxes sont-elles incluses?",
        a: "Non. Toutes les fourchettes sont avant la TPS et la TVQ.",
      },
      {
        q: "Est-ce le prix final?",
        a: "Non. Ce sont des exemples calculés pour une taille typique. Votre prix dépend de vos mesures et de ce qu'on trouve sur place, et on le confirme après une visite gratuite.",
      },
      {
        q: "Et pour une petite réparation?",
        a: `Les petits travaux sont facturés ${repair.hourly} l'heure, avec un minimum de deux heures (${repair.minimum}), avant taxes. Les matériaux sont facturés à part, au prix coûtant, et des frais de déplacement peuvent s'ajouter selon la distance.`,
      },
    ];
  }
  return [
    {
      q: "How much does a small bathroom renovation cost in Laval?",
      a: `For a 5 × 8 ft bathroom redone completely, our range is ${range("bathroom")}, before taxes. The tile, bathtub, toilet, vanity and faucets you choose are on top of that price.`,
    },
    {
      q: "How much does it cost to finish a basement per square foot?",
      a: `Our 600 sq ft example comes to ${range("basement")}, or about ${perSqFt[0]} to ${perSqFt[1]} per square foot, before taxes. The flooring itself is extra, and a basement bathroom is a separate project.`,
    },
    {
      q: "Are materials included?",
      a: "It depends on the job, and it's written under each price. Drywall, joint compound and paint are in our prices. Tile, bathroom fixtures, cabinets and the flooring itself come down to your taste and budget, so you buy them on top.",
    },
    {
      q: "Are taxes included?",
      a: "No. Every range is before GST and QST.",
    },
    {
      q: "Is this the final price?",
      a: "No. These are examples calculated for a typical size. Your price depends on your measurements and on what we find on site, and we confirm it after a free visit.",
    },
    {
      q: "What about a small repair?",
      a: `Small jobs are billed at ${repair.hourly} an hour, with a two-hour minimum (${repair.minimum}), before taxes. Materials are billed separately at cost, and a travel fee may apply depending on distance.`,
    },
  ];
}
