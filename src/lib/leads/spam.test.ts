import { describe, expect, it } from "vitest";
import {
  NO_NAME,
  assessLead,
  couldBeSamePerson,
  fromSpamSource,
  heldNote,
  isImpossiblePhone,
  isSpamSource,
  looksLikeWebAddress,
  toSpamSource,
} from "./spam";
import { labelForSource } from "./breakdown";
import { sanitizeLeadSource } from "@/lib/attribution";

const real = {
  name: "Marie Tremblay",
  phone: "514-555-2210",
  email: "marie@example.com",
  message: "Bonjour, j'ai un dégât d'eau au sous-sol depuis hier. Pouvez-vous passer?",
  secondsOnForm: 48,
};

describe("customers get through", () => {
  it("an ordinary lead, French and English", () => {
    expect(assessLead(real)).toEqual({ spam: false, score: 0, reasons: [] });
    expect(
      assessLead({ ...real, name: "John O'Neil", message: "Kitchen ceiling leak, can someone call me?" }).spam,
    ).toBe(false);
  });

  it("names that contain dots or odd shapes", () => {
    for (const name of ["J.Tremblay", "St.Pierre", "Jean-François D.", "9012-3456 Québec inc.", "Li", "José Ñúñez"]) {
      expect(looksLikeWebAddress(name), name).toBe(false);
      expect(assessLead({ ...real, name }).spam, name).toBe(false);
    }
  });

  it("any one honest mistake on its own", () => {
    expect(assessLead({ ...real, phone: "514-155-2210" }).spam).toBe(false); // mistyped digit
    expect(assessLead({ ...real, message: "Voici l'annonce: https://www.centris.ca/fr/123" }).spam).toBe(false);
    expect(assessLead({ ...real, secondsOnForm: 1.5 }).spam).toBe(false); // autofill
    expect(assessLead({ ...real, emailReused: true }).spam).toBe(false); // a couple sharing a mailbox
    expect(assessLead({ ...real, foreignOrigin: true }).spam).toBe(false);
  });

  it("a customer who mentions a website or Google", () => {
    expect(assessLead({ ...real, message: "I found your website on Google, great reviews." }).score).toBe(0);
  });

  it("the chat form, which sends none of the extra signals", () => {
    expect(assessLead({ name: "Sophie B", phone: "4505552468", email: "s@example.com" }).spam).toBe(false);
  });
});

describe("spam is held", () => {
  it("a web address as the name", () => {
    for (const name of ["https://share.google/abc123", "https://examplename.com", "www.example.com", "examplename.com"]) {
      expect(assessLead({ ...real, name }).spam, name).toBe(true);
    }
  });

  it("the hidden field", () => {
    expect(assessLead({ ...real, trap: "hello" }).spam).toBe(true);
    expect(assessLead({ ...real, trap: "   " }).spam).toBe(false);
  });

  it("two weak signs together", () => {
    expect(assessLead({ ...real, name: "Test User", phone: "+12025550143" }).spam).toBe(true);
    expect(assessLead({ ...real, phone: "+1 167 555 2468", emailReused: true }).spam).toBe(true);
    expect(assessLead({ ...real, message: "Best SEO services, see https://example.com" }).spam).toBe(true);
  });

  it("a flood from one visitor", () => {
    expect(assessLead({ ...real, tooMany: true }).spam).toBe(true);
  });
});

describe("isImpossiblePhone", () => {
  it("accepts numbers that can exist, in any format, and foreign ones", () => {
    for (const p of ["514-555-2210", "(450) 555 1357", "+1 438 555 2468", "15145552210", "+33 6 12 34 56 78", "+374 91 123456"]) {
      expect(isImpossiblePhone(p), p).toBe(false);
    }
  });
  it("rejects numbers that cannot", () => {
    for (const p of ["+1 662 155 2468", "+1 790 555 2468", "+1 167 555 2468", "202-555-0143"]) {
      expect(isImpossiblePhone(p), p).toBe(true);
    }
  });
});

describe("the stored marker", () => {
  it("round-trips the original source", () => {
    for (const s of ["website", "contact:organic_google", "chat:facebook_cpc"]) {
      expect(isSpamSource(toSpamSource(s))).toBe(true);
      expect(fromSpamSource(toSpamSource(s))).toBe(s);
      expect(toSpamSource(toSpamSource(s))).toBe(toSpamSource(s));
    }
    expect(fromSpamSource(toSpamSource(undefined))).toBe("website");
    expect(labelForSource(fromSpamSource("spam:contact:organic_google"))).toBe("Google search");
  });
  it("cannot be claimed by the browser", () => {
    expect(sanitizeLeadSource("spam:contact")).toBeUndefined();
  });
  it("keeps the reason and the message in the note", () => {
    const note = heldNote(["the name is a web address"], "hello there");
    expect(note).toContain("the name is a web address");
    expect(note).toContain("hello there");
  });
});

describe("the same mailbox under two names", () => {
  it("is one customer when a name was shortened, retyped or left out", () => {
    expect(couldBeSamePerson("Marie", "Marie Tremblay")).toBe(true);
    expect(couldBeSamePerson("marie  tremblay ", "Marie Tremblay")).toBe(true);
    expect(couldBeSamePerson(NO_NAME.fr, "Marie Tremblay")).toBe(true);
  });
  it("is still suspicious when the names differ", () => {
    expect(couldBeSamePerson("Marie", "John Smith")).toBe(false);
    expect(couldBeSamePerson("Mar", "Marie")).toBe(false);
  });
});
