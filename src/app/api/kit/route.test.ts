import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const send = vi.fn();
const saveLead = vi.fn();
const allowKitEmail = vi.fn();
vi.mock("resend", () => ({ Resend: class { emails = { send }; } }));
vi.mock("@/lib/leadStore", () => ({ saveLead: (...a: unknown[]) => saveLead(...a) }));
vi.mock("@/lib/chatRateLimit", () => ({
  allowKitEmail: (...a: unknown[]) => allowKitEmail(...a),
  tooManyLeads: async () => false,
}));

async function post(body: unknown) {
  vi.resetModules();
  const { POST } = await import("./route");
  return POST(new Request("https://www.renovisionana.ca/api/kit", { method: "POST", body: JSON.stringify(body) }));
}

beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "test");
  vi.stubEnv("VERCEL_ENV", "production");
  send.mockReset().mockResolvedValue({ error: null });
  saveLead.mockReset().mockResolvedValue({ id: "1", reference: "123456" });
  allowKitEmail.mockReset().mockResolvedValue(true);
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/kit", () => {
  it("saves the lead, emails the kit and tells the owner", async () => {
    const res = await post({ email: " marie@example.com ", locale: "en", timing: "now", source: "web:organic_google", secondsOnForm: 20 });
    expect(await res.json()).toEqual({ ok: true, emailed: true });
    expect(saveLead.mock.calls[0][0]).toMatchObject({
      email: "marie@example.com",
      source: "condo-kit:organic_google",
      marketingConsent: false,
      consent: undefined,
      phone: "",
    });
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0][0]).toMatchObject({ to: "marie@example.com" });
    expect(send.mock.calls[0][0].html).toContain("https://www.renovisionana.ca/en/trousse-degat-eau/kit");
  });

  it("keeps the exact consent wording only when the box was ticked", async () => {
    await post({ email: "a@b.ca", locale: "fr", consentWording: "words", marketingConsent: "yes" });
    expect(saveLead.mock.calls[0][0].consent).toBeUndefined();
    await post({ email: "a@b.ca", locale: "fr", consentWording: "words", marketingConsent: true });
    expect(saveLead.mock.calls[1][0].consent).toMatchObject({ wording: "words", locale: "fr", source: "condo-kit" });
  });

  it("flags a call request with water running as urgent, and needs a real number", async () => {
    expect((await post({ email: "a@b.ca", wantsCall: true, phone: "12" })).status).toBe(400);
    await post({ email: "a@b.ca", wantsCall: true, phone: "514 555-2210", timing: "now" });
    expect(saveLead.mock.calls[0][0]).toMatchObject({ isEmergency: true, phone: "514 555-2210" });
  });

  it("drops a phone number they typed and then unticked", async () => {
    await post({ email: "a@b.ca", wantsCall: false, phone: "514 555-2210" });
    expect(saveLead.mock.calls[0][0].phone).toBe("");
  });

  it("refuses something that is not an email", async () => {
    expect((await post({ email: "nope" })).status).toBe(400);
    expect((await post(null)).status).toBe(400);
    expect(saveLead).not.toHaveBeenCalled();
  });

  it("holds a bot under Spam and emails nobody", async () => {
    const res = await post({ email: "a@b.ca", extraDetails: "x" });
    expect(await res.json()).toEqual({ ok: true, emailed: false });
    expect(saveLead.mock.calls[0][0].source).toBe("spam:condo-kit");
    expect(send).not.toHaveBeenCalled();
  });

  it("skips only the kit email once an address has had its share", async () => {
    allowKitEmail.mockResolvedValue(false);
    const res = await post({ email: "a@b.ca" });
    expect(await res.json()).toEqual({ ok: true, emailed: false });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("does not pretend a call request arrived when it reached nobody", async () => {
    saveLead.mockRejectedValue(new Error("down"));
    send.mockResolvedValue({ error: { message: "down" } });
    expect((await post({ email: "a@b.ca", wantsCall: true, phone: "514 555-2210" })).status).toBe(502);
  });

  it("stores and sends nothing on a test copy of the site", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    const res = await post({ email: "a@b.ca" });
    expect(await res.json()).toEqual({ ok: true, emailed: false, testCopy: true });
    expect(saveLead).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});
