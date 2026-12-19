import { saveLead } from "@/lib/leadStore";
import { allowUnlock, unlockTokenFor, visitorId } from "@/lib/chatRateLimit";

export const runtime = "nodejs";

/**
 * The email step of the estimator (see src/lib/chatRateLimit.ts).
 *
 * After the free estimates, the visitor gives an email to keep going. It is
 * saved as a lead so the owner sees who wanted more, and the browser gets back
 * a token, bound to this visitor, that lets the next messages through. The
 * email alone only unlocks the tool; marketing follow-up needs the separate,
 * unticked consent box, recorded with the exact wording shown (CASL).
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    email?: unknown;
    locale?: unknown;
    marketingConsent?: unknown;
    consentWording?: unknown;
  };
  const email = typeof body.email === "string" ? body.email.trim().slice(0, 200) : "";
  if (!EMAIL.test(email)) {
    return Response.json({ error: "invalid_email" }, { status: 400 });
  }
  if (!(await allowUnlock(request))) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }

  const locale = body.locale === "fr" ? "fr" : "en";
  const marketingConsent = body.marketingConsent === true;
  const wording = typeof body.consentWording === "string" ? body.consentWording.slice(0, 500) : "";

  try {
    await saveLead({
      name: locale === "fr" ? "(courriel seulement)" : "(email only)",
      phone: "",
      email,
      locale,
      marketingConsent,
      consent: marketingConsent
        ? {
            grantedAt: new Date().toISOString(),
            wording,
            locale,
            source: "estimator-email-step",
          }
        : undefined,
      source: "estimator-email-step",
    });
  } catch (err) {
    // Losing the lead is bad; locking a real customer out over it is worse.
    console.error("[chat-unlock] could not save lead:", err);
  }

  return Response.json({ unlockToken: unlockTokenFor(visitorId(request)) });
}
