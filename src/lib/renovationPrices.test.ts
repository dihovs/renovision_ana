import { describe, expect, it } from "vitest";
import {
  renovationPrices,
  renovationPricesFaq,
  smallRepairRate,
  waterDamagePrices,
} from "./renovationPrices";

const dollars = (text: string) => Number(text.replace(/[^0-9]/g, ""));

describe("renovationPrices", () => {
  for (const locale of ["fr", "en"] as const) {
    // renovationPrices throws on a code missing from the price book, so this
    // also catches a job whose items were renamed or removed.
    it(`shows a real ${locale} range for every job, with its materials`, () => {
      for (const row of [...renovationPrices(locale), ...waterDamagePrices(locale)]) {
        expect(dollars(row.low)).toBeGreaterThan(0);
        expect(dollars(row.high)).toBeGreaterThan(dollars(row.low));
        expect(Object.values(row.materials).flat().length).toBeGreaterThan(0);
      }
    });

    it(`quotes the same figures in the ${locale} FAQ as on the page`, () => {
      const answers = renovationPricesFaq(locale).map((item) => item.a).join(" ");
      const rows = new Map(renovationPrices(locale).map((row) => [row.id, row]));
      for (const id of ["bathroom", "basement"]) {
        expect(answers).toContain(rows.get(id)!.low);
        expect(answers).toContain(rows.get(id)!.high);
      }
      expect(answers).toContain(smallRepairRate(locale).hourly);
    });
  }

  it("says the same thing about materials in both languages", () => {
    const en = renovationPrices("en");
    renovationPrices("fr").forEach((row, i) => {
      expect(row.id).toBe(en[i].id);
      for (const status of ["included", "client", "confirm"] as const) {
        expect(row.materials[status].length).toBe(en[i].materials[status].length);
      }
    });
  });
});
