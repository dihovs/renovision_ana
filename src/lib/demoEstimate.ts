// TEMPORARY demo branch, never merge.
export const demoMail: { to: string; subject: string; html: string }[] = [];

export function demoEstimate(locale: "en" | "fr") {
  return {
    scopeSummary:
      locale === "fr"
        ? "Dégât d'eau dans une salle de bain d'environ 5 x 8 pi : assécher, remplacer le placoplâtre mouillé et la céramique de plancher, puis repeindre."
        : "Water damage in a bathroom of about 5 x 8 ft: dry it out, replace the wet drywall and the floor tile, then repaint.",
    scope: [
      ["GEN-SITE-PREP-SM", 1], ["RST-EXTRACT", 40], ["DEM-DRYWALL", 64], ["DEM-TILE-FLR", 40],
      ["RST-DEHUM", 3], ["RST-MONITOR", 2], ["DW-MR", 64], ["DW-TAPE-L4", 64], ["PNT-PRIME-NEW", 64],
      ["PNT-WALL-2", 200], ["TILE-FLR-STD", 40], ["GEN-DUMP-SM", 1], ["GEN-FINAL-CLEAN", 1],
    ].map(([itemCode, quantity]) => ({ itemCode: itemCode as string, quantity: quantity as number })),
  };
}
