import { describe, expect, it } from "vitest";
import {
  KIT_LETTERS,
  buildKitLetter,
  formatKitDate,
  formatKitTime,
  kitBlanks,
  kitFaq,
  kitPhases,
  kitPhotos,
  type KitFields,
} from "./condoKit";
import { parseKitState } from "./condoKitStore";
import { kitLeadSummary, renderKitEmail, renderKitOwnerEmail, type KitRequest } from "./condoKitEmail";

const full: KitFields = {
  name: "Marie Tremblay",
  unit: "304",
  address: "100 rue Exemple, Laval",
  phone: "514 555-2210",
  email: "marie@example.com",
  date: "2026-12-24",
  time: "21:15",
  rooms: "cuisine",
  source: "plafond",
  syndicate: "Syndicat Exemple",
  insurer: "Assureur Exemple",
  policy: "AB-123",
};
const locales = ["fr", "en"] as const;

describe("the kit in two languages", () => {
  it("has the same steps, photos and questions in both, and the counts the page states", () => {
    const steps = (l: "fr" | "en") => kitPhases[l].flatMap((p) => p.steps.map((s) => s.id));
    const photos = (l: "fr" | "en") => kitPhotos[l].flatMap((g) => g.items.map((i) => i.id));
    expect(steps("en")).toEqual(steps("fr"));
    expect(photos("en")).toEqual(photos("fr"));
    expect(steps("fr")).toHaveLength(11);
    expect(photos("fr")).toHaveLength(12);
    expect(KIT_LETTERS).toHaveLength(4);
    expect(kitFaq.en).toHaveLength(kitFaq.fr.length);
    expect(new Set([...steps("fr"), ...photos("fr")]).size).toBe(23);
  });
});

describe("letters", () => {
  it("leaves no blank once every field is filled, and says each detail as typed", () => {
    for (const locale of locales) {
      for (const id of KIT_LETTERS) {
        const { subject, body } = buildKitLetter(id, full, locale);
        for (const blank of Object.values(kitBlanks[locale])) expect(subject + body).not.toContain(blank);
        expect(body).toContain("Marie Tremblay");
        expect(body).toContain("304");
      }
    }
  });

  it("marks every missing detail instead of leaving a gap", () => {
    for (const locale of locales) {
      const { body } = buildKitLetter("insurer", { name: "  " }, locale);
      expect(body).toContain(kitBlanks[locale].name);
      expect(body).toContain(kitBlanks[locale].policy);
      expect(body).not.toContain("undefined");
    }
  });

  it("never argues who pays, who is at fault or what is covered", () => {
    for (const locale of locales) {
      for (const id of KIT_LETTERS) {
        const { body } = buildKitLetter(id, full, locale);
        expect(body).not.toMatch(/franchise|deductible|votre faute|your fault|est couvert|is covered/i);
      }
    }
  });

  it("writes the date typed, not the day before", () => {
    expect(formatKitDate("2026-12-24", "fr")).toBe("24 décembre 2026");
    expect(formatKitDate("2026-12-24", "en")).toBe("December 24, 2026");
    expect(formatKitDate("hier", "fr")).toBe("hier");
    expect(formatKitTime("21:15", "fr")).toBe("21 h 15");
    expect(formatKitTime("09:00", "fr")).toBe("9 h");
    expect(formatKitTime("21:15", "en")).toBe("9:15 PM");
    expect(formatKitTime("00:05", "en")).toBe("12:05 AM");
  });
});

describe("what is kept on the device", () => {
  it("survives anything found in storage", () => {
    const empty = { fields: {}, ticks: [], log: [] };
    expect(parseKitState(null)).toEqual(empty);
    expect(parseKitState("not json")).toEqual(empty);
    expect(parseKitState("null")).toEqual(empty);
    expect(parseKitState('{"ticks":"x","log":[null,{"id":1}]}')).toEqual(empty);
  });
});

describe("emails", () => {
  const request: KitRequest = { email: "marie@example.com", locale: "fr", marketingConsent: false };

  it("says it is a one-off unless they agreed to more", () => {
    const once = renderKitEmail(request, "https://example.com/kit");
    expect(once.html).toContain("C'est le seul courriel");
    expect(once.html).toContain("https://example.com/kit");
    expect(once.html).toContain("68 Boulevard Cartier Ouest");
    const opted = renderKitEmail({ ...request, marketingConsent: true }, "https://example.com/kit");
    expect(opted.html).not.toContain("C'est le seul courriel");
    expect(opted.html).toContain("Pour les arrêter");
  });

  it("tells the owner plainly when someone did not agree to offers", () => {
    expect(renderKitOwnerEmail(request, true).html).toContain("did not agree to offers");
    expect(renderKitOwnerEmail({ ...request, phone: "514 555-2210", timing: "now" }, true).subject).toContain("URGENT");
    expect(kitLeadSummary({ ...request, timing: "recent" })).toContain("Did not ask for a call");
  });

  it("escapes what a visitor typed", () => {
    const { html } = renderKitOwnerEmail({ ...request, phone: "<script>1234567" }, false);
    expect(html).not.toContain("<script>");
  });
});
