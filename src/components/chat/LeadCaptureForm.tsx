"use client";

import Link from "@/components/ui/LocaleLink";
import { useState } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";
import {
  HEARD_ABOUT_OPTIONS,
  HEARD_ABOUT_VALUES,
  shouldAskHeardAbout,
} from "@/lib/leads/heardAbout";
import { isValidEmail, isValidPhone } from "./chatLogic";

/** What someone typed in one form, so the other doesn't ask for it again. */
export type ContactDetails = { name: string; phone: string; email: string };

/**
 * One form, two uses. "visit" books the in-person visit and needs a way to call.
 * "breakdown" emails the line by line estimate, so it needs only the email.
 */
export default function LeadCaptureForm({
  purpose = "visit",
  initial,
  leadSource,
  onSubmit,
  onSkip,
}: {
  purpose?: "visit" | "breakdown";
  initial?: ContactDetails | null;
  /**
   * The attribution token the browser captured, or null. Passed in rather than
   * read here so the form stays a dumb renderer and the decision lives with the
   * caller that already knows the channel.
   */
  leadSource?: string | null;
  onSubmit: (data: {
    name: string;
    phone: string;
    email: string;
    address?: string;
    /** Only ever present when the browser learned nothing — see heardAbout.ts. */
    heardAbout?: string;
    marketingConsent: boolean;
    /**
     * Evidence of consent, not just the answer. The burden of proving consent
     * sits with us, and a bare boolean proves nothing about what was actually
     * agreed to — so we record when it was given, the exact wording shown, the
     * language it was shown in, and where in the site it happened.
     * Only populated when consent was actually granted.
     */
    consent?: {
      grantedAt: string;
      wording: string;
      locale: string;
      source: string;
    };
  }) => void;
  onSkip: () => void;
}) {
  const { t, locale } = useLanguage();
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [address, setAddress] = useState("");
  const [heardAbout, setHeardAbout] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const breakdown = purpose === "breakdown";
  const askHeardAbout = !breakdown && shouldAskHeardAbout(leadSource);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A phone number is optional for a breakdown, but a half-typed one is a slip.
  const canSubmit =
    isValidEmail(email.trim()) &&
    (breakdown
      ? !phone.trim() || isValidPhone(phone)
      : name.trim().length > 1 && isValidPhone(phone));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim() || undefined,
        heardAbout: heardAbout || undefined,
        marketingConsent,
        consent: marketingConsent
          ? {
              grantedAt: new Date().toISOString(),
              wording: t.chat.leadCapture.consent,
              locale,
              source: breakdown ? "chat-widget-breakdown-form" : "chat-widget-lead-form",
            }
          : undefined,
      });
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-base outline-none focus:border-brand-blue";

  const emailInput = (
    <input
      type="email"
      value={email}
      onChange={(e) => setEmail(e.target.value)}
      placeholder={t.chat.leadCapture.email}
      aria-label={t.chat.leadCapture.email}
      autoComplete="email"
      className={inputClass}
    />
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-2.5 border-t border-black/10 bg-brand-blue-light/40 p-3">
      <p className="text-sm font-semibold text-charcoal">
        {breakdown ? t.chat.breakdown.intro : t.chat.leadCapture.intro}
      </p>
      {/* First when it is the only thing we need. */}
      {breakdown && emailInput}
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={breakdown ? t.chat.breakdown.name : t.chat.leadCapture.name}
        className={inputClass}
      />
      <input
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder={breakdown ? t.chat.breakdown.phone : t.chat.leadCapture.phone}
        className={inputClass}
      />
      {!breakdown && emailInput}
      {!breakdown && (
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder={t.chat.leadCapture.address}
          className={inputClass}
        />
      )}
      {/* Asked only when attribution found nothing, and never required. It is
          the last input on a form somebody with a flooding basement is filling
          in — it must not be the reason they stop. */}
      {askHeardAbout && (
        <select
          value={heardAbout}
          onChange={(e) => setHeardAbout(e.target.value)}
          aria-label={t.chat.leadCapture.heardLabel}
          className={`${inputClass} cursor-pointer ${heardAbout ? "" : "text-charcoal/50"}`}
        >
          <option value="">{t.chat.leadCapture.heardLabel}</option>
          {HEARD_ABOUT_VALUES.map((value) => (
            <option key={value} value={value}>
              {HEARD_ABOUT_OPTIONS[value][locale === "fr" ? "fr" : "en"]}
            </option>
          ))}
        </select>
      )}
      <label className="flex cursor-pointer items-start gap-2 text-xs leading-snug text-charcoal/70">
        <input
          type="checkbox"
          checked={marketingConsent}
          onChange={(e) => setMarketingConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-brand-green"
        />
        <span>{t.chat.leadCapture.consent}</span>
      </label>
      {/* Notice at collection. Belongs at the point the details are handed
          over, not only behind a footer link — this is where someone decides
          whether to give them. */}
      <p className="text-[11px] leading-snug text-charcoal/55">
        {t.chat.leadCapture.privacyNotice}{" "}
        <Link
          href="/privacy"
          target="_blank"
          className="font-semibold text-brand-blue underline-offset-2 hover:underline"
        >
          {t.footer.privacy}
        </Link>
      </p>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={!canSubmit || submitting}
          className="flex-1 cursor-pointer rounded-lg bg-brand-green px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-green-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "..." : breakdown ? t.chat.breakdown.submit : t.chat.leadCapture.submit}
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="cursor-pointer text-xs font-semibold text-charcoal/50 hover:text-charcoal"
        >
          {breakdown ? t.chat.breakdown.back : t.chat.leadCapture.later}
        </button>
      </div>
    </form>
  );
}
