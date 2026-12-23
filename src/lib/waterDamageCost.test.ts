import { describe, expect, it } from "vitest";
import { waterDamageCostFaq, waterDamageExamples } from "./waterDamageCost";

const dollars = (text: string) => Number(text.replace(/[^0-9]/g, ""));

describe("waterDamageCost", () => {
  for (const locale of ["fr", "en"] as const) {
    it(`shows a real range on every ${locale} example after rounding to $50`, () => {
      for (const ex of waterDamageExamples(locale)) {
        expect(dollars(ex.low)).toBeGreaterThan(0);
        expect(dollars(ex.high)).toBeGreaterThan(dollars(ex.low));
      }
    });

    it(`quotes the same figures in the ${locale} FAQ as on the example cards`, () => {
      const answer = waterDamageCostFaq[locale][0].a;
      const byId = new Map(waterDamageExamples(locale).map((ex) => [ex.id, ex]));
      for (const id of ["ceiling", "basement"]) {
        expect(answer).toContain(byId.get(id)!.low);
        expect(answer).toContain(byId.get(id)!.high);
      }
    });
  }
});
