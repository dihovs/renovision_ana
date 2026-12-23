import { describe, expect, it } from "vitest";
import { calculateEstimate } from "./calculate";
import { TYPICAL_ROOM_SIZES } from "./data/roomSizes";
import { MODEL_RISK_FACTORS, assessRisk, customerRiskNote, ownerRiskNote } from "./risk";

describe("assessRisk", () => {
  it("lowers the range only for a job with a photo and nothing unresolved", () => {
    expect(assessRisk([], true)).toEqual({ shiftPercent: -5, factors: [] });
  });

  it("keeps the ordinary range when only the photo is missing", () => {
    expect(assessRisk([], false)).toEqual({ shiftPercent: 0, factors: ["no_photos"] });
  });

  it("raises the range for an unknown, and never by more than 10%", () => {
    expect(assessRisk(["subfloor_unknown"], true).shiftPercent).toBe(5);
    expect(assessRisk(["subfloor_unknown"], false).shiftPercent).toBe(10);
    expect(assessRisk(MODEL_RISK_FACTORS, false).shiftPercent).toBe(10);
  });

  it("treats a vague size as a risk, even with a photo", () => {
    expect(assessRisk(["size_uncertain"], true).shiftPercent).toBe(5);
    expect(assessRisk(["size_uncertain"], false).shiftPercent).toBe(10);
  });

  it("never lowers a price when the model leaves the answer out", () => {
    expect(assessRisk(undefined, true)).toEqual({ shiftPercent: 0, factors: [] });
    expect(assessRisk("none", true)).toEqual({ shiftPercent: 0, factors: [] });
  });

  it("ignores unknown and repeated factors, and a photo claim from the model", () => {
    expect(assessRisk(["made_up", "size_uncertain", "size_uncertain", "no_photos"], true)).toEqual({
      shiftPercent: 5,
      factors: ["size_uncertain"],
    });
  });
});

describe("the adjusted range", () => {
  it("moves the range, not the calculated price, which always stays inside it", () => {
    const scope = [{ itemCode: "GEN-FLOOR-PROT", quantity: 1000 }]; // $1,650.00
    for (const [shift, low, high] of [
      [-5, 141_075, 172_425],
      [0, 148_500, 181_500],
      [10, 163_350, 199_650],
    ]) {
      const result = calculateEstimate(scope, shift);
      expect([result.lowCents, result.highCents]).toEqual([low, high]);
      expect(result.expectedCents).toBe(165_000);
      expect(result.totalCents).toBe(calculateEstimate(scope).totalCents);
      expect(low).toBeLessThan(165_000);
      expect(high).toBeGreaterThan(165_000);
    }
  });
});

describe("the notes", () => {
  it("says nothing about an ordinary range", () => {
    expect(customerRiskNote(assessRisk([], false), "en")).toBe(null);
  });

  it("names the reasons in the visitor's language, without a percentage", () => {
    const risk = assessRisk(["subfloor_unknown"], false);
    const en = customerRiskNote(risk, "en") ?? "";
    const fr = customerRiskNote(risk, "fr") ?? "";
    expect(en).toContain("the condition of the subfloor");
    expect(fr).toContain("l'état du sous-plancher");
    expect((en + fr).includes("%")).toBe(false);
  });

  it("gives the owner the move and the reasons, and rejects junk from the browser", () => {
    expect(ownerRiskNote(assessRisk(["subfloor_unknown"], true))).toBe(
      "Range moved up 5% from the calculated price. Still unknown: Unknown subfloor condition.",
    );
    expect(ownerRiskNote({ shiftPercent: 9000, factors: ["<b>x</b>"] })).toBe(
      "Range moved up 10% from the calculated price. Still unknown: nothing flagged.",
    );
    expect(ownerRiskNote(null)).toBe(null);
    expect(ownerRiskNote({ shiftPercent: "5" })).toBe(null);
  });
});

describe("typical room sizes", () => {
  it("lists an area that matches each size", () => {
    for (const { size, sqFt } of TYPICAL_ROOM_SIZES) {
      const [w, l] = size.match(/\d+/g)!.map(Number);
      expect(w * l).toBe(sqFt);
    }
  });
});
