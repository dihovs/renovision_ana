/**
 * The price list's exclusion notes, in French.
 *
 * The notes in ./data/lineItems.ts exist in English only, and that file is
 * generated from the cost database, so the French lives here instead of being
 * lost on the next regeneration. Keyed by the exact English note;
 * breakdown.test.ts fails when a note in the price list has no French here.
 */
const EXCLUSIONS_FR: Record<string, string> = {
  "Assumes standard white/light colour and moderate preparation":
    "Pour une couleur blanche ou pâle standard et une préparation modérée",
  "Cast iron priced separately": "Baignoire en fonte : prix à part",
  "Countertop and disposal separate": "Comptoir et disposition des débris à part",
  "Countertop purchase excluded": "Achat du comptoir non inclus",
  "Custom glass excluded": "Verre sur mesure non inclus",
  "Deep stains, board replacement and specialty finishes excluded":
    "Taches profondes, remplacement de planches et finis spéciaux non inclus",
  "Does not include specialty negative-air containment":
    "Confinement spécialisé à pression négative non inclus",
  "Door hardware allowance limited": "Provision limitée pour la quincaillerie de porte",
  "Electrical and exterior ducting excluded": "Électricité et conduit extérieur non inclus",
  "Final price subject to electrician quotation": "Prix final selon la soumission de l'électricien",
  "Final price subject to plumber quotation": "Prix final selon la soumission du plombier",
  "Finished fixtures and tiles excluded; plumbing/electrical separate":
    "Appareils et céramique non inclus; plomberie et électricité à part",
  "Finished flooring purchase excluded": "Achat du revêtement de sol non inclus",
  "Finished flooring supplied by client unless allowance included":
    "Revêtement de sol fourni par le client, sauf si une provision est incluse",
  "Fire assembly certification excluded": "Certification de résistance au feu non incluse",
  "Government fees excluded": "Frais gouvernementaux non inclus",
  "Hazardous waste excluded": "Matières dangereuses non incluses",
  "Heavy or oversized delivery excluded": "Livraison lourde ou surdimensionnée non incluse",
  "Licensed electrician required; site conditions may change price":
    "Électricien licencié requis; l'état des lieux peut changer le prix",
  "Licensed plumbing alterations excluded": "Modifications de plomberie par un plombier licencié non incluses",
  "Licensed plumbing connection excluded": "Raccordement par un plombier licencié non inclus",
  "Plumbing cap or flange repair excluded": "Bouchon de plomberie ou réparation de la bride non inclus",
  "Plumbing connection excluded": "Raccordement de plomberie non inclus",
  "Plumbing disconnect excluded": "Débranchement de la plomberie non inclus",
  "Roof/wall penetration and long duct run excluded":
    "Percement du toit ou du mur et long conduit non inclus",
  "Standard white or light colour; major repairs excluded":
    "Couleur blanche ou pâle standard; réparations majeures non incluses",
  "Structural/load-bearing work excluded": "Travaux de structure ou de mur porteur non inclus",
  "Subfloor repair excluded": "Réparation du sous-plancher non incluse",
  "Subject to licensed plumber confirmation": "À confirmer par un plombier licencié",
  "Tile purchase excluded": "Achat de la céramique non inclus",
};

/** The note in the customer's language, or null when there is none to give. */
export function exclusionNote(note: string | null, locale: "en" | "fr"): string | null {
  if (!note) return null;
  return locale === "fr" ? (EXCLUSIONS_FR[note] ?? null) : note;
}
