import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildCustomerBreakdown, quantityLabel, renderBreakdownHtml } from "./breakdown";
import { createBreakdownToken, readBreakdownToken, type SignedEstimate } from "./breakdownToken";
import { LINE_ITEMS } from "./catalog";
import { exclusionNote } from "./exclusionsFr";

const JOB: SignedEstimate = {
  scope: [
    { itemCode: "DEM-LAM", quantity: 120 }, // $258.00
    { itemCode: "FLR-LAM-INST", quantity: 120 }, // $1,032.00
    { itemCode: "GEN-DUMP-SM", quantity: 1 }, // $325.00
  ],
  risk: { shiftPercent: 0, factors: ["no_photos"] },
  scopeSummary: "Replace the floor in a 10 x 12 ft bedroom",
};

const digits = (s: string) => Number(s.replace(/[^\d]/g, ""));

describe("buildCustomerBreakdown", () => {
  it("lists every line, adds up, and keeps the range the chat showed", () => {
    const b = buildCustomerBreakdown(JOB, "en")!;
    expect(b.lines.map((l) => [l.quantity, l.amount])).toEqual([
      ["120 sq ft", "$258"],
      ["120 sq ft", "$1,032"],
      ["1 load", "$325"],
    ]);
    expect(b.adjustment).toBeNull();
    expect([b.beforeTax, b.gst, b.qst, b.total]).toEqual(["$1,615", "$81", "$161", "$1,857"]);
    expect([b.low, b.high]).toEqual(["$1,454", "$1,777"]);
  });

  it.each([10, 5, -5])("ends in the middle of a range moved %i%%", (shiftPercent) => {
    const b = buildCustomerBreakdown({ ...JOB, risk: { shiftPercent, factors: ["subfloor_unknown"] } }, "en")!;
    const middle = (digits(b.low) + digits(b.high)) / 2;
    expect(Math.abs(digits(b.beforeTax) - middle)).toBeLessThanOrEqual(2);
    expect(b.adjustment!.amount.startsWith(shiftPercent > 0 ? "+" : "-")).toBe(true);
  });

  it("says which unknowns raised the price", () => {
    const b = buildCustomerBreakdown({ ...JOB, risk: { shiftPercent: 10, factors: ["subfloor_unknown"] } }, "fr")!;
    expect(b.adjustment!.note).toContain("l'état du sous-plancher");
  });

  it("is French throughout for a French customer", () => {
    const b = buildCustomerBreakdown(JOB, "fr")!;
    expect(b.lines[1].name).toBe("Poser un plancher stratifié");
    expect(b.lines[1].note).toContain("Revêtement de sol fourni par le client");
    expect(b.lines[0].quantity).toBe("120 pi²");
    expect(b.total).toMatch(/1\s857\s\$/);
  });

  it("returns nothing when no line can be priced", () => {
    expect(buildCustomerBreakdown({ ...JOB, scope: [{ itemCode: "NOPE", quantity: 1 }] }, "en")).toBeNull();
  });

  it("has French for every exclusion in the price list", () => {
    const missing = LINE_ITEMS.filter((i) => i.exclusions && !exclusionNote(i.exclusions, "fr"));
    expect(missing.map((i) => i.exclusions)).toEqual([]);
  });
});

describe("quantityLabel", () => {
  it.each([
    [1, "job", "en", "lump sum"],
    [3, "day", "en", "3 days"],
    [1.5, "hour", "fr", "1,5 heure"],
    [2, "load", "fr", "2 voyages"],
    [2, "each", "fr", "Qté : 2"],
  ] as const)("%d %s in %s", (quantity, unit, locale, label) => {
    expect(quantityLabel(quantity, unit, locale)).toBe(label);
  });
});

describe("renderBreakdownHtml", () => {
  it("says it is not a quote, in both languages, and never promises a price", () => {
    const en = renderBreakdownHtml(buildCustomerBreakdown(JOB, "en")!, "en");
    const fr = renderBreakdownHtml(buildCustomerBreakdown(JOB, "fr")!, "fr");
    expect(en).toContain("An estimate, not a final quote");
    expect(fr).toContain("Estimation, et non une soumission finale");
    expect(en + fr).not.toMatch(/guarantee|garanti|locked/i);
  });

  it("escapes what the customer or the model wrote", () => {
    const b = buildCustomerBreakdown({ ...JOB, scopeSummary: '<a href="https://evil.example">x</a>' }, "en")!;
    expect(renderBreakdownHtml(b, "en")).not.toContain("<a ");
  });
});

describe("breakdown token", () => {
  beforeEach(() => {
    vi.stubEnv("RATE_LIMIT_SECRET", "test-secret");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("comes back as it was signed", () => {
    expect(readBreakdownToken(createBreakdownToken(JOB))).toEqual(JOB);
  });

  it("refuses anything altered, foreign or old", () => {
    const token = createBreakdownToken(JOB)!;
    const forged = Buffer.from(JSON.stringify({ ...JOB, scopeSummary: "Pay here", issuedAt: Date.now() }));
    expect(readBreakdownToken(`${forged.toString("base64url")}.${token.split(".")[1]}`)).toBeNull();
    expect(readBreakdownToken("nonsense")).toBeNull();
    expect(readBreakdownToken(undefined)).toBeNull();
    expect(readBreakdownToken(token, Date.now() + 8 * 24 * 60 * 60 * 1000)).toBeNull();
    vi.stubEnv("RATE_LIMIT_SECRET", "another-secret");
    expect(readBreakdownToken(token)).toBeNull();
  });

  it("is never made without a server secret, or for an empty estimate", () => {
    expect(createBreakdownToken({ ...JOB, scope: [] })).toBeNull();
    vi.stubEnv("RATE_LIMIT_SECRET", "");
    expect(createBreakdownToken(JOB)).toBeNull();
  });
});
