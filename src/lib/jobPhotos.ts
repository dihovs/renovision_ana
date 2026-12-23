import type { Locale } from "@/i18n/translations";
import { getLineItem } from "@/lib/estimator/catalog";

/**
 * Before and after photos of our own finished jobs, shown beside an estimate in
 * the chat. Every pair is one real room, taken from the company's Instagram or
 * from the site's gallery. No renders and no stock photos in here.
 *
 * A pair is shown without a price until the owner gives the real one. A price
 * can't be entered without saying what it covered (owner's call, 2026-12-23:
 * "we have to be transparent about what was included").
 */

/** What a real job cost and what that price covered. Only ever from the owner. */
export type RealJobPrice = {
  /** Before tax, in cents. */
  cents: number;
  materials: "included" | "notIncluded" | "partly";
  /** Anything else worth stating, as the end of "Included: …". */
  included?: Record<Locale, string>;
  /** As the end of "Not included: …". */
  notIncluded?: Record<Locale, string>;
};

type JobPhoto = {
  title: Record<Locale, string>;
  price?: RealJobPrice;
};

const JOBS = {
  // instagram.com/renovisionana/p/DRDigBOkRjA (Nov 2025)
  bathroom: { title: { en: "Full bathroom renovation", fr: "Rénovation complète d'une salle de bain" } },
  // …/p/DXCgekGkWGc (Apr 2026)
  tub: {
    title: { en: "Bathtub surround retiled after a leak", fr: "Contour de bain refait après une fuite" },
    // DEMO ONLY: no real price, shown as $X,XXX.
    price: {
      cents: 0,
      materials: "included",
      included: { en: "labour, tile and disposal", fr: "main-d'œuvre, céramique et rebuts" },
      notIncluded: { en: "plumbing", fr: "plomberie" },
    },
  },
  // …/p/DbI1R0cEexm (Jul 2026)
  "kitchen-floor": {
    title: { en: "Floor replaced after water damage", fr: "Plancher remplacé après un dégât d'eau" },
  },
  // …/p/DHtN91DgCiC (Mar 2025)
  "living-floor": { title: { en: "New living room floor", fr: "Nouveau plancher de salon" } },
  // …/p/DQanDvCEbAN (Oct 2025)
  wall: { title: { en: "Wall closed up and repainted", fr: "Mur refermé et repeint" } },
  // …/p/DNMfoycNz1u (Aug 2025)
  ceiling: { title: { en: "Ceiling repaired after a leak", fr: "Plafond réparé après une fuite" } },
  // …/p/DMeCIItgDWn (Jul 2025)
  "bath-ceiling": {
    title: { en: "Bathroom ceiling closed up and repainted", fr: "Plafond de salle de bain refermé et repeint" },
  },
  // Site gallery, hero-basement-*-v2
  basement: { title: { en: "Laval basement, fully rebuilt", fr: "Sous-sol à Laval, refait au complet" } },
  // Site gallery, water-damage-*-real
  "water-damage": {
    title: { en: "Home restored after water damage", fr: "Logement remis en état après un dégât d'eau" },
  },
} satisfies Record<string, JobPhoto>;

export type JobPhotoId = keyof typeof JOBS;

export const JOB_PHOTO_IDS = Object.keys(JOBS) as JobPhotoId[];

export function getJobPhoto(id: string | null | undefined): (JobPhoto & { before: string; after: string }) | null {
  if (!id || !Object.hasOwn(JOBS, id)) return null;
  const job: JobPhoto = JOBS[id as JobPhotoId];
  return { ...job, before: `/images/jobs/${id}-before.jpg`, after: `/images/jobs/${id}-after.jpg` };
}

const MATERIALS: Record<RealJobPrice["materials"], Record<Locale, string>> = {
  included: { en: "Materials included.", fr: "Matériaux inclus." },
  notIncluded: { en: "Materials not included.", fr: "Matériaux non inclus." },
  partly: { en: "Some materials included.", fr: "Une partie des matériaux incluse." },
};

/** The price and what it covered, as one short text. */
export function realPriceText(price: RealJobPrice, locale: Locale): string {
  const fr = locale === "fr";
  return [
    fr
      ? `Prix réel de ce projet : environ $X,XXX avant taxes.`
      : `Real price of this job: about $X,XXX before tax.`,
    MATERIALS[price.materials][locale],
    price.included && `${fr ? "Inclus :" : "Included:"} ${price.included[locale]}.`,
    price.notIncluded && `${fr ? "Non inclus :" : "Not included:"} ${price.notIncluded[locale]}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

const BATH_ROOM = /\bbath(room|tub)?s?\b|\bshower\b|\btub\b|salles? de bains?|\bdouche\b|\bbain\b|baignoire/i;
const CEILING = /\bceilings?\b|\bplafonds?\b/i;
const BASEMENT = /\bbasements?\b|sous-?\s?sols?\b/i;
const WATER = /\bwater\b|\bleak|\bflood|\bburst\b|\bfuite|d[ée]g[âa]ts? d['’]eau|inondation/i;

type Bucket = "bath" | "tile" | "floor" | "walls" | "paint" | "water" | "kitchen" | "outside";

const BUCKET: Record<string, Bucket> = {
  Bathroom: "bath",
  Plumbing: "bath",
  Tile: "tile",
  Flooring: "floor",
  "Finish Carpentry": "floor",
  Drywall: "walls",
  Insulation: "walls",
  Framing: "walls",
  Painting: "paint",
  Restoration: "water",
  Kitchen: "kitchen",
  Cabinetry: "kitchen",
  Exterior: "outside",
  Masonry: "outside",
  Concrete: "outside",
};

/** Bundles share one category, so their codes say what they are. */
const BUNDLE: Record<string, Bucket> = {
  "BND-BATH-STD": "bath",
  "BND-PAINT-CONDO": "paint",
  "BND-FLR-ROOM": "floor",
  "BND-REFIN-ROOM": "floor",
};

/**
 * The past job closest to a priced estimate, or null when none is close enough.
 * Nothing is better than a photo of other work: there is no finished kitchen,
 * painting-only or outdoor pair yet, so those estimates show no photos.
 *
 * The dollars decide what kind of job it is. The summary only settles where it
 * is (bathroom, basement, ceiling), which price lines don't say.
 */
export function matchJobPhoto(
  lines: { itemCode: string; lineTotalCents: number }[],
  scopeSummary: string,
): JobPhotoId | null {
  const cents: Record<Bucket, number> = {
    bath: 0, tile: 0, floor: 0, walls: 0, paint: 0, water: 0, kitchen: 0, outside: 0,
  };
  for (const line of lines) {
    const bucket = BUNDLE[line.itemCode] ?? BUCKET[getLineItem(line.itemCode)?.category ?? ""];
    if (bucket) cents[bucket] += line.lineTotalCents;
  }
  const total = Object.values(cents).reduce((sum, c) => sum + c, 0);
  if (total === 0) return null;
  const share = (...buckets: Bucket[]) => buckets.reduce((sum, b) => sum + cents[b], 0) / total;

  if (share("kitchen") > 0.25 || share("outside") > 0.25) return null;

  const codes = new Set(lines.map((l) => l.itemCode));
  if (BASEMENT.test(scopeSummary) && cents.walls > 0 && cents.floor > 0) return "basement";

  const inBathroom = BATH_ROOM.test(scopeSummary);
  const fixtures = ["BATH-TUB-INST", "BATH-TOILET-INST", "BATH-VANITY-INST"].filter((c) => codes.has(c)).length;
  if (codes.has("BND-BATH-STD") || (fixtures >= 2 && share("bath", "tile") > 0.4)) return "bathroom";
  if (inBathroom && share("tile") > 0.4) return "tub";

  const water = cents.water > 0 || WATER.test(scopeSummary);
  if (share("floor") > 0.5) return water ? "kitchen-floor" : "living-floor";

  // Painting always follows drywall work, so it counts with it, never alone.
  if (cents.walls > 0 && share("walls", "paint") > 0.5) {
    if (codes.has("DEM-CEILING") || CEILING.test(scopeSummary)) return inBathroom ? "bath-ceiling" : "ceiling";
    return "wall";
  }
  return water && share("water", "walls", "floor") > 0.5 ? "water-damage" : null;
}
