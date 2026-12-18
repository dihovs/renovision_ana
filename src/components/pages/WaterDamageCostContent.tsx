"use client";

import Link from "@/components/ui/LocaleLink";
import { useLanguage } from "@/i18n/LanguageProvider";
import ChatWidget from "@/components/chat/ChatWidget";
import CtaBand from "@/components/home/CtaBand";
import Reveal from "@/components/ui/Reveal";
import { SITE_PHONE, SITE_PHONE_TEL } from "@/lib/constants";
import type { CostFaqItem, ExampleRow, RateRow } from "@/lib/waterDamageCost";

/**
 * Water damage repair cost page — /estimation/water-damage.
 *
 * The first of the per-renovation cost pages: one search ("coût réparation
 * dégât d'eau Laval"), one page, with the estimator embedded and real numbers
 * written into the HTML, because Google never sees what the chat produces.
 * Every figure arrives as props computed on the server from the price book
 * (src/lib/waterDamageCost.ts), so the catalog never ships to the browser and
 * the page can't drift from what the estimator quotes.
 */

const copy = {
  fr: {
    eyebrow: "Prix 2027 · Laval et Montréal",
    title: "Combien coûte la réparation d'un dégât d'eau à Laval?",
    intro:
      "Les vrais prix de notre liste de prix, pas une moyenne nationale. Voyez ce que coûtent l'assèchement, la démolition et la reconstruction, puis obtenez votre propre fourchette en quelques minutes avec l'estimateur ci-dessous. Gratuit, sans courriel.",
    ctaCall: "Urgence? Appelez",
    toolTitle: "Estimez votre dégât d'eau maintenant",
    toolIntro:
      "Choisissez « Rénovation complète / dégâts d'eau », décrivez ce qui est mouillé et ajoutez des photos si vous en avez. Aucune coordonnée demandée pour voir le prix.",
    examplesTitle: "Trois exemples chiffrés",
    examplesIntro:
      "Calculés avec la même liste de prix que l'estimateur. Fourchettes avant taxes; votre prix dépend de ce qu'on trouve une fois les murs ouverts.",
    beforeTax: "avant taxes",
    ratesTitle: "Nos tarifs par poste",
    ratesIntro:
      "Main-d'œuvre et équipement par unité, tirés de notre liste de prix. Un vrai chantier combine plusieurs de ces postes.",
    rateHeadItem: "Poste",
    rateHeadRate: "Tarif",
    factorsTitle: "Ce qui fait varier le prix",
    factors: [
      "La surface mouillée et la hauteur atteinte par l'eau dans les murs",
      "Le temps écoulé avant le séchage : plus il est long, plus il faut ouvrir",
      "Le type de plancher : un flottant se retire, un bois franc cloué demande plus",
      "Le plafond ou les murs mitoyens en condo, qui demandent du confinement",
      "Les finis que vous choisissez pour la reconstruction",
    ],
    insuranceTitle: "Et l'assurance?",
    insuranceBody:
      "Un dégât soudain et accidentel est généralement couvert, moins votre franchise. Nous consignons les relevés d'humidité et les photos dès la première visite pour que votre expert en sinistre traite le dossier sans aller-retour.",
    insuranceLink: "Lire : réclamation pour dégât d'eau au Québec",
    serviceLink: "Notre service de dégât d'eau",
    ceilingLink: "Dégât d'eau au plafond : quoi faire",
    faqTitle: "Questions fréquentes",
    allLink: "Estimer un autre type de rénovation",
  },
  en: {
    eyebrow: "2027 prices · Laval & Montreal",
    title: "How Much Does Water Damage Repair Cost in Laval?",
    intro:
      "Real numbers from our own price list, not a national average. See what drying, demolition and rebuilding cost, then get your own range in minutes with the estimator below. Free, no email.",
    ctaCall: "Emergency? Call",
    toolTitle: "Estimate your water damage now",
    toolIntro:
      "Pick “Full Renovation / Water Damage Restoration”, describe what got wet and add photos if you have them. No contact details needed to see the price.",
    examplesTitle: "Three priced examples",
    examplesIntro:
      "Calculated from the same price list the estimator uses. Ranges before taxes; your price depends on what we find once walls are open.",
    beforeTax: "before taxes",
    ratesTitle: "Our rates, line by line",
    ratesIntro:
      "Labour and equipment per unit, from our price list. A real job combines several of these.",
    rateHeadItem: "Item",
    rateHeadRate: "Rate",
    factorsTitle: "What moves the price",
    factors: [
      "How much area got wet, and how high the water climbed in the walls",
      "How long it sat before drying started: the longer, the more gets opened up",
      "The type of floor: floating floors lift out, nail-down hardwood takes more",
      "Condo ceilings and shared walls, which need containment",
      "The finishes you pick for the rebuild",
    ],
    insuranceTitle: "What about insurance?",
    insuranceBody:
      "Sudden, accidental water damage is usually covered, minus your deductible. We log moisture readings and photos from the first visit so your adjuster can process the claim without back-and-forth.",
    insuranceLink: "Read: water damage claims in Quebec",
    serviceLink: "Our water damage service",
    ceilingLink: "Ceiling water damage: what to do",
    faqTitle: "Frequently asked questions",
    allLink: "Estimate another kind of renovation",
  },
};

export default function WaterDamageCostContent({
  rates,
  examples,
  faq,
}: {
  rates: RateRow[];
  examples: ExampleRow[];
  faq: CostFaqItem[];
}) {
  const { locale } = useLanguage();
  const c = copy[locale];

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pt-20 pb-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-green-dark">
            {c.eyebrow}
          </p>
          <h1 className="mt-3 font-heading text-4xl font-extrabold text-brand-blue sm:text-5xl">
            {c.title}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-charcoal/75">{c.intro}</p>
          <a
            href={`tel:${SITE_PHONE_TEL}`}
            className="mt-6 inline-block text-sm font-bold text-brand-blue underline underline-offset-4"
          >
            {c.ctaCall} {SITE_PHONE}
          </a>
        </div>
      </section>

      {/* Same inline estimator as /estimation; data-estimate-cta hides the
          floating launcher while this one is on screen. */}
      <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-heading text-2xl font-bold text-brand-blue sm:text-3xl">
            {c.toolTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-charcoal/70">
            {c.toolIntro}
          </p>
        </div>
        <div data-estimate-cta className="mt-8">
          <ChatWidget variant="inline" />
        </div>
      </section>

      <section className="bg-brand-blue-light/40 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-heading text-3xl font-bold text-brand-blue sm:text-4xl">
              {c.examplesTitle}
            </h2>
            <p className="mt-3 text-sm text-charcoal/70">{c.examplesIntro}</p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {examples.map((ex, i) => (
              <Reveal
                key={ex.id}
                delayMs={i * 120}
                className="flex flex-col rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5"
              >
                <h3 className="font-heading text-lg font-bold text-brand-blue">{ex.title}</h3>
                <p className="mt-3 font-heading text-2xl font-extrabold text-brand-green-dark">
                  {ex.low} – {ex.high}
                </p>
                <p className="text-xs text-charcoal/55">{c.beforeTax}</p>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-charcoal/75">{ex.desc}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="text-center font-heading text-3xl font-bold text-brand-blue sm:text-4xl">
          {c.ratesTitle}
        </h2>
        <p className="mt-3 text-center text-sm text-charcoal/70">{c.ratesIntro}</p>
        <table className="mt-8 w-full text-left text-sm">
          <thead>
            <tr className="border-b border-black/10 text-xs uppercase tracking-wider text-charcoal/55">
              <th scope="col" className="py-2 pr-4 font-bold">{c.rateHeadItem}</th>
              <th scope="col" className="py-2 text-right font-bold">{c.rateHeadRate}</th>
            </tr>
          </thead>
          <tbody>
            {rates.map((r) => (
              <tr key={r.code} className="border-b border-black/5">
                <td className="py-2.5 pr-4 text-charcoal/80">{r.label}</td>
                <td className="py-2.5 text-right font-bold whitespace-nowrap text-brand-blue">{r.rate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mx-auto grid max-w-5xl gap-8 px-4 pb-20 sm:px-6 md:grid-cols-2 lg:px-8">
        <div className="rounded-2xl border border-black/5 bg-white p-7 shadow-sm">
          <h2 className="font-heading text-2xl font-bold text-brand-blue">{c.factorsTitle}</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-charcoal/75">
            {c.factors.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-black/5 bg-white p-7 shadow-sm">
          <h2 className="font-heading text-2xl font-bold text-brand-blue">{c.insuranceTitle}</h2>
          <p className="mt-4 text-sm leading-relaxed text-charcoal/75">{c.insuranceBody}</p>
          <ul className="mt-5 space-y-2 text-sm font-bold">
            <li>
              <Link href="/blog/insurance-claim-water-damage-quebec" className="text-brand-green hover:underline">
                {c.insuranceLink} ›
              </Link>
            </li>
            <li>
              <Link href="/services/water-damage" className="text-brand-green hover:underline">
                {c.serviceLink} ›
              </Link>
            </li>
            <li>
              <Link href="/services/water-damage/ceiling" className="text-brand-green hover:underline">
                {c.ceilingLink} ›
              </Link>
            </li>
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6 lg:px-8">
        <h2 className="text-center font-heading text-3xl font-bold text-brand-blue sm:text-4xl">
          {c.faqTitle}
        </h2>
        <div className="mt-10 space-y-6">
          {faq.map(({ q, a }) => (
            <Reveal key={q} className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
              <h3 className="font-heading text-base font-bold text-brand-blue">{q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-charcoal/75">{a}</p>
            </Reveal>
          ))}
        </div>
        <p className="mt-10 text-center text-sm font-bold">
          <Link href="/estimation" className="text-brand-green hover:underline">
            {c.allLink} ›
          </Link>
        </p>
      </section>

      <CtaBand />
    </>
  );
}
