import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { calculateEstimate } from "@/lib/estimator/calculate";
import { JOB_PHOTO_IDS, getJobPhoto, matchJobPhoto, realPriceText } from "./jobPhotos";

const match = (summary: string, ...scope: [string, number][]) =>
  matchJobPhoto(calculateEstimate(scope.map(([itemCode, quantity]) => ({ itemCode, quantity }))).lines, summary);

describe("matchJobPhoto", () => {
  it("shows a full bathroom for a full bathroom", () => {
    expect(match("Full bathroom renovation, 5x8 ft", ["BND-BATH-STD", 1])).toBe("bathroom");
    expect(
      match("Salle de bain complète", ["BATH-TUB-INST", 1], ["BATH-TOILET-INST", 1], ["BATH-VANITY-INST", 1], ["TILE-FLR-STD", 40]),
    ).toBe("bathroom");
  });

  it("shows the retiled tub for bathroom tile alone", () => {
    expect(match("Retile the tub surround", ["TILE-WALL-STD", 60], ["TILE-WP-WALL", 60])).toBe("tub");
    expect(match("Céramique autour du bain", ["TILE-WALL-STD", 60])).toBe("tub");
  });

  it("tells an ordinary floor from one replaced after water", () => {
    expect(match("New floor in two bedrooms", ["DEM-LAM", 300], ["FLR-LAM-INST", 300], ["TRIM-BASE-INST", 80])).toBe("living-floor");
    expect(match("Plancher à remplacer après un dégât d'eau", ["DEM-HARDWOOD", 200], ["FLR-HW-NAIL", 200])).toBe("kitchen-floor");
  });

  it("tells walls from ceilings, and a bathroom ceiling from another", () => {
    expect(match("Close a wall and repaint", ["DW-INST-12", 60], ["DW-TAPE-L4", 60], ["PNT-WALL-2", 120])).toBe("wall");
    expect(match("Réparer le plafond du salon", ["DW-PATCH-LG", 1], ["PNT-CEIL-2", 150])).toBe("ceiling");
    expect(match("Bathroom ceiling repair", ["DEM-CEILING", 40], ["DW-MR", 40], ["PNT-CEIL-2", 40])).toBe("bath-ceiling");
  });

  it("shows the basement for a basement rebuild only", () => {
    expect(match("Finish the basement, 600 sq ft", ["FRM-WALL-2X4", 80], ["DW-INST-12", 900], ["FLR-LVP-INST", 600])).toBe("basement");
    expect(match("New floor in the basement", ["FLR-LVP-INST", 600])).toBe("living-floor");
  });

  it("shows water damage for drying work", () => {
    expect(match("Burst pipe in a condo", ["RST-EMERG", 1], ["RST-EXTRACT", 300], ["RST-DEHUM", 5])).toBe("water-damage");
  });

  it("shows nothing where we have no pair of that work", () => {
    expect(match("New kitchen cabinets", ["CAB-INST-BASE", 10], ["CAB-INST-WALL", 10], ["PNT-WALL-2", 200])).toBeNull();
    expect(match("Repaint the living room", ["PNT-WALL-2", 500])).toBeNull();
    expect(match("Repoint the brick", ["EXT-REPOINT", 50])).toBeNull();
    expect(match("Deliver materials", ["GEN-DELIVERY", 1])).toBeNull();
    expect(match("")).toBeNull();
  });
});

describe("job photos", () => {
  it("has both pictures for every job", () => {
    for (const id of JOB_PHOTO_IDS) {
      const job = getJobPhoto(id)!;
      expect(existsSync(`public${job.before}`), job.before).toBe(true);
      expect(existsSync(`public${job.after}`), job.after).toBe(true);
    }
  });

  it("ignores an id it doesn't know", () => {
    expect(getJobPhoto("kitchen")).toBeNull();
    expect(getJobPhoto("toString")).toBeNull();
    expect(getJobPhoto(null)).toBeNull();
  });

  it("always says whether a real price included the materials", () => {
    const price = { cents: 1_250_000, materials: "notIncluded" as const, included: { en: "labour and disposal", fr: "main-d'œuvre et rebuts" } };
    expect(realPriceText(price, "en")).toBe(
      "Real price of this job: about $12,500 before tax. Materials not included. Included: labour and disposal.",
    );
    expect(realPriceText(price, "fr")).toContain("Matériaux non inclus.");
  });
});
