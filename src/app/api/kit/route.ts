import { Resend } from "resend";
import { NextResponse } from "next/server";
import { sanitizeLeadSource } from "@/lib/attribution";
import { allowKitEmail, tooManyLeads } from "@/lib/chatRateLimit";
import { KIT_OPEN_PATH } from "@/lib/condoKit";
import {
  kitLeadSummary,
  renderKitEmail,
  renderKitOwnerEmail,
  type KitRequest,
  type KitTiming,
} from "@/lib/condoKitEmail";
import { LEADS_NOTIFY_EMAIL, SITE_EMAIL, SITE_NAME } from "@/lib/constants";
import { saveLead } from "@/lib/leadStore";
import { assessLead, heldNote, toSpamSource } from "@/lib/leads/spam";
import { localeUrl } from "@/lib/seo";

export const runtime = "nodejs";

/**
 * The form on /trousse-degat-eau: email the free condo kit, keep the lead.
 *
 * Asking for the kit is not agreeing to marketing. That is a separate box,
 * unticked, stored with the exact words shown (CASL), and the owner's email
 * says plainly which of the two happened.
 *
 * On a Vercel preview nothing is stored and nothing is emailed, so a test copy
 * of the site can be tried freely. `testCopy` tells the page to say so.
 */
const TEST_COPY = process.env.VERCEL_ENV === "preview";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TIMINGS: KitTiming[] = ["now", "recent", "preparing"];

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  const body = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const email = text(body.email, 200);
  if (!EMAIL.test(email)) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }
  const wantsCall = body.wantsCall === true;
  const phone = wantsCall ? text(body.phone, 40) : "";
  if (wantsCall && phone.replace(/\D/g, "").length < 7) {
    return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
  }

  const marketingConsent = body.marketingConsent === true;
  const kit: KitRequest = {
    email,
    locale: body.locale === "en" ? "en" : "fr",
    timing: TIMINGS.find((t) => t === body.timing),
    phone: phone || undefined,
    marketingConsent,
    consentWording: marketingConsent ? text(body.consentWording, 500) : undefined,
  };

  if (TEST_COPY) return NextResponse.json({ ok: true, emailed: false, testCopy: true });

  const name = kit.locale === "fr" ? "(courriel seulement)" : "(email only)";
  const verdict = assessLead({
    name,
    phone,
    email,
    trap: body.extraDetails,
    secondsOnForm: body.secondsOnForm,
    tooMany: await tooManyLeads(request),
  });
  // "web:facebook_cpc" from the browser, stored as "condo-kit:facebook_cpc".
  const token = sanitizeLeadSource(body.source)?.split(":")[1];
  const source = token ? `condo-kit:${token}` : "condo-kit";

  let recorded = false;
  try {
    const stored = await saveLead({
      name,
      email,
      phone,
      locale: kit.locale,
      marketingConsent,
      consent: marketingConsent
        ? {
            grantedAt: new Date().toISOString(),
            wording: kit.consentWording ?? "",
            locale: kit.locale,
            source: "condo-kit",
          }
        : undefined,
      scopeSummary: kitLeadSummary(kit),
      isEmergency: kit.phone && kit.timing === "now" ? true : undefined,
      source: verdict.spam ? toSpamSource(source) : source,
      notes: verdict.spam ? heldNote(verdict.reasons) : undefined,
    });
    recorded = stored !== null;
  } catch (err) {
    console.error("[condo-kit] could not save lead:", err);
  }

  // Held as spam: stored under Spam, nobody is emailed. The answer is the same
  // one a real visitor gets when the email can't go out, and the kit opens.
  if (verdict.spam && recorded) return NextResponse.json({ ok: true, emailed: false });

  let emailed = false;
  if (process.env.RESEND_API_KEY) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const fromAddress = process.env.LEADS_FROM_EMAIL || SITE_EMAIL;

    if (!verdict.spam && (await allowKitEmail(request, email))) {
      try {
        const { error } = await resend.emails.send({
          from: `Artush from ${SITE_NAME} <${fromAddress}>`,
          to: email,
          replyTo: LEADS_NOTIFY_EMAIL,
          ...renderKitEmail(kit, localeUrl(kit.locale, KIT_OPEN_PATH)),
        });
        if (error) console.error("[condo-kit] kit email rejected:", error);
        else emailed = true;
      } catch (err) {
        console.error("[condo-kit] kit email failed:", err);
      }
    }

    try {
      const { error } = await resend.emails.send({
        from: process.env.LEADS_FROM_EMAIL || `${SITE_NAME} <${SITE_EMAIL}>`,
        to: LEADS_NOTIFY_EMAIL,
        replyTo: email,
        ...renderKitOwnerEmail(kit, emailed),
      });
      if (error) console.error("[condo-kit] owner email rejected:", error);
      else recorded = true;
    } catch (err) {
      console.error("[condo-kit] owner email failed:", err);
    }
  }

  // A call request that reached nobody must not look like it did.
  if (kit.phone && !recorded) {
    return NextResponse.json({ error: "not_recorded" }, { status: 502 });
  }
  return NextResponse.json({ ok: true, emailed });
}
