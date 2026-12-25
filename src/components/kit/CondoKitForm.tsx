"use client";

import { useEffect, useRef, useState } from "react";
import Link from "@/components/ui/LocaleLink";
import { useLanguage } from "@/i18n/LanguageProvider";
import { IconCheckCircle } from "@/components/ui/icons";
import { isValidPhone } from "@/components/chat/chatLogic";
import { leadSourceFor } from "@/lib/attribution";
import { KIT_OPEN_PATH } from "@/lib/condoKit";
import type { KitTiming } from "@/lib/condoKitEmail";
import { SITE_ADDRESS, SITE_EMAIL, SITE_PHONE, SITE_PHONE_TEL } from "@/lib/constants";

/**
 * Email in, kit out. Only the email is required.
 *
 * Two boxes, both unticked. The first asks for a phone call and reveals the
 * phone field. The second is the marketing consent, kept apart from getting the
 * kit, with who is asking, how to reach them and how to stop in its wording
 * (CASL). That exact wording is sent along as the consent record.
 */
const copy = {
  fr: {
    title: "Recevez la trousse gratuite",
    intro: "Elle s'ouvre tout de suite et vous la recevez aussi par courriel.",
    timingLabel: "Où en êtes-vous?",
    timing: [
      { value: "now", label: "Ça coule en ce moment" },
      { value: "recent", label: "C'est arrivé récemment" },
      { value: "preparing", label: "Je me prépare" },
    ],
    email: "Votre courriel",
    call: "J'aimerais qu'on m'appelle (en semaine, de 9 h à 17 h)",
    phone: "Votre téléphone",
    consent:
      "J'accepte aussi de recevoir à l'occasion des conseils et des offres de Renovision AnA par courriel. Je peux me désabonner en tout temps.",
    optional: "facultatif",
    submit: "Recevoir la trousse",
    sending: "Un instant...",
    privacy: "Votre courriel sert à vous envoyer la trousse. Nous ne le vendons jamais.",
    privacyLink: "Politique de confidentialité",
    badEmail: "Vérifiez votre courriel : il manque peut-être quelque chose.",
    badPhone: "Entrez un numéro où vous joindre, ou décochez la case de l'appel.",
    failed: "L'envoi n'a pas fonctionné. Réessayez, ou appelez-nous au",
    doneTitle: "Votre trousse est prête",
    doneSent: "Nous l'avons aussi envoyée à",
    doneNotSent: "Le courriel n'est pas parti cette fois. Ouvrez la trousse et ajoutez-la à vos favoris.",
    doneTest: "Ceci est une copie d'essai du site : rien n'a été enregistré ni envoyé.",
    doneCall: "Nous vous appelons en semaine, entre 9 h et 17 h.",
    open: "Ouvrir ma trousse",
  },
  en: {
    title: "Get the free kit",
    intro: "It opens right away, and you get it by email too.",
    timingLabel: "Where are you at?",
    timing: [
      { value: "now", label: "Water is running now" },
      { value: "recent", label: "It happened recently" },
      { value: "preparing", label: "I'm getting ready" },
    ],
    email: "Your email",
    call: "I'd like a call (weekdays, 9 AM to 5 PM)",
    phone: "Your phone",
    consent:
      "I also agree to get occasional tips and offers from Renovision AnA by email. I can unsubscribe at any time.",
    optional: "optional",
    submit: "Get the kit",
    sending: "One moment...",
    privacy: "We use your email to send you the kit. We never sell it.",
    privacyLink: "Privacy policy",
    badEmail: "Please check your email: something may be missing.",
    badPhone: "Enter a number we can reach you at, or untick the call box.",
    failed: "That didn't go through. Try again, or call us at",
    doneTitle: "Your kit is ready",
    doneSent: "We also sent it to",
    doneNotSent: "The email didn't go out this time. Open the kit and bookmark it.",
    doneTest: "This is a test copy of the site: nothing was saved or sent.",
    doneCall: "We'll call you on a weekday, between 9 AM and 5 PM.",
    open: "Open my kit",
  },
} as const;

type Done = { emailed: boolean; testCopy: boolean };

export default function CondoKitForm() {
  const { locale } = useLanguage();
  const c = copy[locale];

  const [timing, setTiming] = useState<KitTiming | "">("");
  const [email, setEmail] = useState("");
  const [wantsCall, setWantsCall] = useState(false);
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [extraDetails, setExtraDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<"badEmail" | "badPhone" | "failed" | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  const shownAt = useRef<number | null>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    shownAt.current = Date.now();
  }, []);
  // The form is replaced on success, so focus has to follow or a screen reader
  // is left on a button that no longer exists.
  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setError("badEmail");
    if (wantsCall && !isValidPhone(phone)) return setError("badPhone");
    setSending(true);
    setError(null);
    try {
      const source = leadSourceFor("web");
      const res = await fetch("/api/kit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          locale,
          ...(timing ? { timing } : {}),
          wantsCall,
          ...(wantsCall ? { phone: phone.trim() } : {}),
          marketingConsent: consent,
          ...(consent ? { consentWording: c.consent } : {}),
          ...(source ? { source } : {}),
          ...(extraDetails ? { extraDetails } : {}),
          ...(shownAt.current ? { secondsOnForm: (Date.now() - shownAt.current) / 1000 } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        emailed?: boolean;
        testCopy?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(
          data.error === "invalid_email" ? "badEmail" : data.error === "invalid_phone" ? "badPhone" : "failed",
        );
        return;
      }
      setDone({ emailed: data.emailed === true, testCopy: data.testCopy === true });
    } catch {
      setError("failed");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div
        ref={doneRef}
        tabIndex={-1}
        className="rounded-2xl bg-white p-6 text-center shadow-xl ring-1 ring-black/5 outline-none sm:p-8"
      >
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-green-light text-brand-green-dark">
          <IconCheckCircle className="h-7 w-7" />
        </span>
        <h2 className="mt-4 font-heading text-2xl font-bold text-brand-blue">{c.doneTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed text-charcoal/75">
          {done.testCopy ? (
            c.doneTest
          ) : done.emailed ? (
            <>
              {c.doneSent} <strong className="break-all">{email.trim()}</strong>.
            </>
          ) : (
            c.doneNotSent
          )}
        </p>
        {wantsCall && !done.testCopy && (
          <p className="mt-2 text-sm font-semibold text-charcoal/80">{c.doneCall}</p>
        )}
        <Link
          href={KIT_OPEN_PATH}
          className="mt-6 block rounded-full bg-brand-green-dark px-7 py-4 text-center font-heading font-bold uppercase tracking-[0.08em] text-white transition-colors hover:bg-brand-green"
        >
          {c.open}
        </Link>
      </div>
    );
  }

  const input =
    "mt-1.5 w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-base outline-none transition-colors focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl bg-white p-6 shadow-xl ring-1 ring-black/5 sm:p-8"
    >
      <h2 className="font-heading text-2xl font-bold text-brand-blue">{c.title}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-charcoal/70">{c.intro}</p>

      {/* Off-screen, never announced, never focusable: a value here is a bot. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="kit-extra-details">Extra details</label>
        <input
          id="kit-extra-details"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          data-1p-ignore
          data-lpignore="true"
          value={extraDetails}
          onChange={(e) => setExtraDetails(e.target.value)}
        />
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-charcoal">{c.timingLabel}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {c.timing.map((option) => (
            <label key={option.value} className="cursor-pointer">
              <input
                type="radio"
                name="kit-timing"
                value={option.value}
                checked={timing === option.value}
                onChange={() => setTiming(option.value)}
                className="peer sr-only"
              />
              <span className="block rounded-full border border-black/15 px-3.5 py-2 text-sm font-medium text-charcoal/80 transition-colors peer-checked:border-brand-blue peer-checked:bg-brand-blue peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-blue">
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label htmlFor="kit-email" className="mt-5 block text-sm font-semibold text-charcoal">
        {c.email}
      </label>
      <input
        id="kit-email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setError(null);
        }}
        aria-invalid={error === "badEmail"}
        aria-describedby={error ? "kit-error" : undefined}
        className={input}
      />

      <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm leading-snug text-charcoal/80">
        <input
          type="checkbox"
          checked={wantsCall}
          onChange={(e) => {
            setWantsCall(e.target.checked);
            setError(null);
          }}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-brand-green-dark"
        />
        <span>{c.call}</span>
      </label>
      {wantsCall && (
        <div className="mt-3">
          <label htmlFor="kit-phone" className="block text-sm font-semibold text-charcoal">
            {c.phone}
          </label>
          <input
            id="kit-phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setError(null);
            }}
            aria-invalid={error === "badPhone"}
            aria-describedby={error ? "kit-error" : undefined}
            className={input}
          />
        </div>
      )}

      {error && (
        <p id="kit-error" role="alert" className="mt-3 text-sm font-medium text-red-700">
          {c[error]}
          {error === "failed" && (
            <>
              {" "}
              <a href={`tel:${SITE_PHONE_TEL}`} className="whitespace-nowrap underline">
                {SITE_PHONE}
              </a>
              .
            </>
          )}
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className="mt-5 w-full cursor-pointer rounded-full bg-brand-green-dark px-7 py-4 font-heading font-bold uppercase tracking-[0.08em] text-white transition-colors hover:bg-brand-green disabled:cursor-wait disabled:opacity-60"
      >
        {sending ? c.sending : c.submit}
      </button>

      <label className="mt-5 flex cursor-pointer items-start gap-3 border-t border-black/10 pt-4 text-xs leading-relaxed text-charcoal/70">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-brand-green-dark"
        />
        <span>
          {c.consent} <span className="text-charcoal/60">({c.optional})</span>
        </span>
      </label>
      <p className="mt-3 text-xs leading-relaxed text-charcoal/65">
        {c.privacy}{" "}
        <Link href="/privacy" className="font-semibold text-brand-blue underline-offset-2 hover:underline">
          {c.privacyLink}
        </Link>
        <br />
        Renovision AnA, {SITE_ADDRESS.streetAddress}, {SITE_ADDRESS.addressLocality} (
        {SITE_ADDRESS.addressRegion}) {SITE_ADDRESS.postalCode}, {SITE_EMAIL}
      </p>
    </form>
  );
}
