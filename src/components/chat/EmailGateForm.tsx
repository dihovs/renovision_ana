"use client";

import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";

/**
 * The email step after a visitor's free estimates (see
 * src/lib/chatRateLimit.ts). The chat has already said why it's asking.
 *
 * The email only unlocks the estimator. Marketing is a separate box, unticked
 * by default, and its exact wording is sent along as consent evidence (CASL),
 * the same way LeadCaptureForm records it.
 */
export default function EmailGateForm({ onUnlocked }: { onUnlocked: (token: string) => void }) {
  const { t, locale } = useLanguage();
  const [email, setEmail] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fr = locale === "fr";
  const canSubmit = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/chat/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          locale,
          marketingConsent,
          consentWording: marketingConsent ? t.chat.leadCapture.consent : undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { unlockToken?: string };
      if (!res.ok || !data.unlockToken) {
        setError(
          res.status === 429
            ? fr
              ? "Trop d'essais. Réessayez plus tard."
              : "Too many tries. Please try again later."
            : fr
              ? "Vérifiez votre courriel et réessayez."
              : "Please check your email address and try again.",
        );
        return;
      }
      onUnlocked(data.unlockToken);
    } catch {
      setError(fr ? "Une erreur est survenue. Réessayez." : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2.5 border-t border-black/10 bg-brand-blue-light/40 p-3">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={t.chat.leadCapture.email}
        autoComplete="email"
        className="w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-base outline-none focus:border-brand-blue"
      />
      <label className="flex cursor-pointer items-start gap-2 text-xs leading-snug text-charcoal/70">
        <input
          type="checkbox"
          checked={marketingConsent}
          onChange={(e) => setMarketingConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-brand-green"
        />
        <span>{t.chat.leadCapture.consent}</span>
      </label>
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
      <button
        type="submit"
        disabled={!canSubmit || submitting}
        className="w-full cursor-pointer rounded-lg bg-brand-green px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-green-dark disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? "..." : fr ? "Continuer" : "Continue"}
      </button>
    </form>
  );
}
