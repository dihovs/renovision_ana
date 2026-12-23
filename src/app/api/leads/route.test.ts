import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBreakdownToken } from "@/lib/estimator/breakdownToken";

type Mail = { to: string; subject: string; html: string };
const { sent, saved, history } = vi.hoisted(() => ({
  sent: [] as { to: string; subject: string; html: string }[],
  saved: [] as Record<string, unknown>[],
  history: { reused: false, tooMany: false, mailFails: false },
}));

vi.mock("resend", () => ({
  Resend: class {
    emails = {
      send: async (mail: Mail) => {
        if (history.mailFails) return { error: { message: "down" } };
        sent.push(mail);
        return { error: null };
      },
    };
  },
}));
vi.mock("@/lib/leadStore", () => ({
  isConfigured: true,
  uploadLeadPhotos: async () => [],
  saveLead: async (lead: Record<string, unknown>) => {
    saved.push(lead);
    return { id: "row-1", reference: "123456" };
  },
}));
vi.mock("@/lib/leads/spamHistory", () => ({ isEmailReused: async () => history.reused }));
vi.mock("@/lib/chatRateLimit", () => ({
  tooManyLeads: async () => history.tooMany,
  visitorId: () => "visitor",
  unlockTokenFor: () => "unlock-token",
}));

import { POST } from "./route";

const CUSTOMER = "customer@example.com";
const token = () =>
  createBreakdownToken({
    scope: [{ itemCode: "DEM-LAM", quantity: 120 }],
    risk: { shiftPercent: 0, factors: ["no_photos"] },
    scopeSummary: "Remove a bedroom floor",
  });

async function post(body: Record<string, unknown>) {
  const res = await POST(
    new Request("https://www.renovisionana.ca/api/leads", { method: "POST", body: JSON.stringify(body) }),
  );
  return { status: res.status, json: (await res.json()) as Record<string, unknown> };
}
const toCustomer = () => sent.find((m) => m.to === CUSTOMER);

describe("POST /api/leads, line by line estimate", () => {
  beforeEach(() => {
    sent.length = 0;
    saved.length = 0;
    Object.assign(history, { reused: false, tooMany: false, mailFails: false });
    vi.stubEnv("RATE_LIMIT_SECRET", "test-secret");
    vi.stubEnv("RESEND_API_KEY", "test");
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("needs only an email, saves the lead and sends both emails", async () => {
    const { status, json } = await post({
      purpose: "breakdown",
      breakdownToken: token(),
      email: CUSTOMER,
      locale: "en",
    });
    expect(status).toBe(200);
    expect(json).toMatchObject({ breakdownSent: true, unlockToken: "unlock-token", reference: "123456" });
    expect(saved[0]).toMatchObject({ name: "(email only)", phone: "", email: CUSTOMER });
    expect(saved[0].notes).toContain("Asked for the line by line estimate");
    expect(sent).toHaveLength(2);
    expect(toCustomer()!.html).toContain("Remove floating laminate / vinyl floor");
    expect(toCustomer()!.html).toContain("Hi,");
    expect(toCustomer()!.html).not.toContain("email only");
  });

  it("writes to a French customer in French", async () => {
    await post({ purpose: "breakdown", breakdownToken: token(), email: CUSTOMER, name: "Marie", locale: "fr" });
    expect(toCustomer()!.subject).toContain("ligne par ligne");
    expect(toCustomer()!.html).toContain("Bonjour Marie,");
    expect(toCustomer()!.html).toContain("Enlever le plancher flottant");
  });

  it("mails only what the server priced, never lines from the request", async () => {
    await post({
      purpose: "breakdown",
      breakdownToken: token(),
      email: CUSTOMER,
      lines: [{ name: "Pay at evil.example", quantity: 1, unit: "job", total: "$1" }],
      scopeSummary: "evil.example",
    });
    expect(toCustomer()!.html).not.toContain("evil.example");
  });

  it("refuses an email-only request without a signed estimate", async () => {
    expect((await post({ purpose: "breakdown", breakdownToken: "x", email: CUSTOMER })).status).toBe(400);
    expect((await post({ email: CUSTOMER })).status).toBe(400);
    expect(saved).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it("holds spam: stored, nobody emailed, and says the detail was not sent", async () => {
    history.tooMany = true;
    const { status } = await post({ purpose: "breakdown", breakdownToken: token(), email: CUSTOMER });
    expect(status).toBe(200);
    expect(saved[0].source).toBe("spam:website");
    expect(saved[0].notes).toContain("(not sent)");
    expect(sent).toHaveLength(0);
  });

  it("admits it when the email did not go out", async () => {
    history.mailFails = true;
    const { status, json } = await post({ purpose: "breakdown", breakdownToken: token(), email: CUSTOMER });
    expect(status).toBe(200);
    expect(json.breakdownSent).toBe(false);
  });

  it("puts the same detail in a visit confirmation, and leaves other leads alone", async () => {
    const visit = { name: "Marie Tremblay", phone: "514 555 1234", email: CUSTOMER, locale: "en" };
    const booked = await post({ ...visit, breakdownToken: token() });
    expect(booked.json).not.toHaveProperty("unlockToken");
    expect(toCustomer()!.subject).toContain("We've received your request");
    expect(toCustomer()!.html).toContain("Estimated total before taxes");

    sent.length = 0;
    await post({ ...visit, scopeSummary: "Shelves" });
    expect(toCustomer()!.html).not.toContain("Estimated total before taxes");
    expect(saved[1].notes).toBeUndefined();
  });
});
