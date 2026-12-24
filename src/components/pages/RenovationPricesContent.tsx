"use client";

import Link from "@/components/ui/LocaleLink";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useChat } from "@/components/chat/ChatProvider";
import CtaBand from "@/components/home/CtaBand";
import type { JobMaterials, PriceFaqItem, PriceRow, WaterDamageRow } from "@/lib/renovationPrices";

/**
 * Usual price ranges for common jobs — /estimation/renovation-prices.
 *
 * Every figure arrives as props computed on the server from the price book
 * (src/lib/renovationPrices.ts), so the catalog never ships to the browser.
 * Each price sits right above what it includes, what the customer buys on top
 * and what is left out: a range without that is not a transparent price.
 */

const copy = {
  fr: {
    eyebrow: "Prix 2027 · Laval et Montréal",
    title: "Prix de rénovation à Laval : combien coûtent les travaux courants",
    intro:
      "Voici nos prix, affichés avant même que vous nous appeliez. Chaque fourchette est calculée avec la liste de prix de notre estimateur, et on vous dit quels matériaux sont inclus et lesquels vous achetez en plus.",
    notes: [
      "Les prix sont avant la TPS et la TVQ.",
      "Les tailles sont des exemples typiques, pas les chantiers d'un client.",
      "Le prix final est confirmé après une visite gratuite.",
    ],
    tableTitle: "Les fourchettes en un coup d'œil",
    headJob: "Travaux",
    headPrice: "Avant taxes",
    detailTitle: "Ce que chaque prix comprend",
    beforeTax: "avant taxes",
    materials: {
      included: "Matériaux inclus",
      client: "À acheter en plus",
      confirm: "À confirmer avant publication",
    },
    work: "Travaux inclus",
    excluded: "Non inclus",
    serviceLink: "Voir ce service",
    waterTitle: "Après un dégât d'eau",
    waterIntro: "Trois exemples, séchage et reconstruction compris.",
    waterLink: "Voir le détail et nos tarifs pour un dégât d'eau",
    repairTitle: "Petites réparations",
    repairBody: (hourly: string, minimum: string) =>
      `${hourly} l'heure, minimum deux heures (${minimum}), avant taxes. C'est la main-d'œuvre seulement : les matériaux sont facturés à part, au prix coûtant, et des frais de déplacement peuvent s'ajouter.`,
    factorsTitle: "Ce qui fait varier votre prix",
    factors: [
      "Vos mesures exactes : plus elles sont précises, plus la fourchette est juste",
      "L'état du sous-plancher et de ce qui se cache derrière les murs",
      "Le format de la céramique : la mosaïque et les grands formats demandent plus de travail",
      "Tout déplacement de plomberie ou d'électricité",
    ],
    ctaTitle: "Votre projet est différent?",
    ctaBody: "L'estimateur fait le même calcul avec vos mesures. La fourchette est gratuite.",
    ctaButton: "Calculer mon prix",
    faqTitle: "Questions fréquentes",
  },
  en: {
    eyebrow: "2027 prices · Laval & Montreal",
    title: "Renovation Prices in Laval: What Common Jobs Cost",
    intro:
      "These are our prices, out in the open before you even call. Each range is calculated from the price list our estimator uses, and we tell you which materials are included and which ones you buy on top.",
    notes: [
      "Prices are before GST and QST.",
      "Sizes are typical examples, not a customer's job.",
      "The final price is confirmed after a free visit.",
    ],
    tableTitle: "The ranges at a glance",
    headJob: "Job",
    headPrice: "Before taxes",
    detailTitle: "What each price covers",
    beforeTax: "before taxes",
    materials: {
      included: "Materials included",
      client: "You buy on top",
      confirm: "To confirm before publishing",
    },
    work: "Work included",
    excluded: "Not included",
    serviceLink: "See this service",
    waterTitle: "After water damage",
    waterIntro: "Three examples, with drying and rebuilding.",
    waterLink: "See the details and our water damage rates",
    repairTitle: "Small repairs",
    repairBody: (hourly: string, minimum: string) =>
      `${hourly} an hour, two-hour minimum (${minimum}), before taxes. That is labour only: materials are billed separately at cost, and a travel fee may apply.`,
    factorsTitle: "What moves your price",
    factors: [
      "Your exact measurements: the more precise they are, the closer the range",
      "The condition of the subfloor and of what is behind the walls",
      "Tile format: mosaics and large tiles take more work",
      "Any plumbing or electrical work that has to move",
    ],
    ctaTitle: "Is your project different?",
    ctaBody: "The estimator does the same math with your measurements. The range is free.",
    ctaButton: "Price my project",
    faqTitle: "Frequently asked questions",
  },
};

type MaterialsCopy = (typeof copy)["fr"]["materials"];

const MATERIAL_STYLE = {
  included: "bg-brand-green-light text-brand-green-dark",
  client: "bg-brand-blue-light text-brand-blue-dark",
  confirm: "bg-amber-100 text-amber-900",
} as const;

function MaterialsList({ materials, labels }: { materials: JobMaterials; labels: MaterialsCopy }) {
  return (
    <dl className="space-y-2">
      {(["included", "client", "confirm"] as const)
        .filter((status) => materials[status].length > 0)
        .map((status) => (
          <div key={status} className={`rounded-lg px-3.5 py-2.5 text-sm ${MATERIAL_STYLE[status]}`}>
            <dt className="font-bold">{labels[status]}</dt>
            <dd className="mt-0.5 leading-relaxed first-letter:uppercase">
              {materials[status].join("; ")}
            </dd>
          </div>
        ))}
    </dl>
  );
}

export default function RenovationPricesContent({
  jobs,
  waterDamage,
  repair,
  faq,
}: {
  jobs: PriceRow[];
  waterDamage: WaterDamageRow[];
  repair: { hourly: string; minimum: string };
  faq: PriceFaqItem[];
}) {
  const { locale } = useLanguage();
  const { openChat } = useChat();
  const c = copy[locale];

  return (
    <>
      <section className="mx-auto max-w-3xl px-4 pt-20 pb-12 sm:px-6 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-widest text-brand-green-dark">{c.eyebrow}</p>
        <h1 className="mt-3 font-heading text-4xl font-extrabold text-brand-blue sm:text-5xl">{c.title}</h1>
        <p className="mt-5 text-lg leading-relaxed text-charcoal/75">{c.intro}</p>
        <ul className="mt-6 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-charcoal/75">
          {c.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6 lg:px-8">
        <h2 className="font-heading text-2xl font-bold text-brand-blue sm:text-3xl">{c.tableTitle}</h2>
        <table className="mt-6 w-full text-left">
          <thead>
            <tr className="border-b border-black/10 text-sm text-charcoal/70">
              <th scope="col" className="py-2 pr-4 font-bold">{c.headJob}</th>
              <th scope="col" className="py-2 text-right font-bold">{c.headPrice}</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id} className="border-b border-black/5 align-top">
                <td className="py-3.5 pr-4">
                  <a href={`#${job.id}`} className="font-bold text-brand-blue underline-offset-4 hover:underline">
                    {job.title}
                  </a>
                  <span className="mt-0.5 block text-sm text-charcoal/70">{job.size}</span>
                </td>
                <td className="py-3.5 text-right font-bold text-charcoal">
                  <span className="whitespace-nowrap">{job.low}</span>{" "}
                  <span className="whitespace-nowrap">
                    {locale === "fr" ? "à" : "to"} {job.high}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="bg-brand-blue-light/40 py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-3xl font-bold text-brand-blue sm:text-4xl">{c.detailTitle}</h2>
          <div className="mt-10 space-y-6">
            {jobs.map((job) => (
              <article
                key={job.id}
                id={job.id}
                className="grid scroll-mt-28 gap-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5 md:grid-cols-2 md:gap-10 md:p-8"
              >
                <div>
                  <h3 className="font-heading text-xl font-bold text-brand-blue">{job.title}</h3>
                  <p className="mt-1 text-sm text-charcoal/70">{job.size}</p>
                  <p className="mt-4 font-heading text-2xl font-extrabold text-brand-green-dark">
                    {job.low} {locale === "fr" ? "à" : "to"} {job.high}
                  </p>
                  <p className="text-sm text-charcoal/70">{c.beforeTax}</p>
                  <div className="mt-5">
                    <MaterialsList materials={job.materials} labels={c.materials} />
                  </div>
                </div>
                <div className="space-y-4 text-sm leading-relaxed text-charcoal/80">
                  <div>
                    <h4 className="font-bold text-charcoal">{c.work}</h4>
                    <p className="mt-1">{job.work}</p>
                  </div>
                  <div>
                    <h4 className="font-bold text-charcoal">{c.excluded}</h4>
                    <p className="mt-1">{job.excluded}</p>
                  </div>
                  <Link href={job.href} className="inline-block font-bold text-brand-green-dark hover:underline">
                    {c.serviceLink}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="font-heading text-3xl font-bold text-brand-blue sm:text-4xl">{c.waterTitle}</h2>
        <p className="mt-3 text-charcoal/75">{c.waterIntro}</p>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {waterDamage.map((row) => (
            <article key={row.id} className="rounded-2xl p-6 ring-1 ring-black/10">
              <h3 className="font-heading text-lg font-bold text-brand-blue">{row.title}</h3>
              <p className="mt-3 font-heading text-xl font-extrabold text-brand-green-dark">
                {row.low} {locale === "fr" ? "à" : "to"} {row.high}
              </p>
              <p className="mb-4 text-sm text-charcoal/70">{c.beforeTax}</p>
              <MaterialsList materials={row.materials} labels={c.materials} />
            </article>
          ))}
        </div>
        <Link
          href="/estimation/water-damage"
          className="mt-6 inline-block text-sm font-bold text-brand-green-dark hover:underline"
        >
          {c.waterLink}
        </Link>

        <div className="mt-16 grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="font-heading text-2xl font-bold text-brand-blue">{c.repairTitle}</h2>
            <p className="mt-3 leading-relaxed text-charcoal/75">{c.repairBody(repair.hourly, repair.minimum)}</p>
          </div>
          <div>
            <h2 className="font-heading text-2xl font-bold text-brand-blue">{c.factorsTitle}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-charcoal/75">
              {c.factors.map((factor) => (
                <li key={factor}>{factor}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-brand-blue-light/40 py-16">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-heading text-3xl font-bold text-brand-blue">{c.ctaTitle}</h2>
          <p className="mt-3 text-charcoal/75">{c.ctaBody}</p>
          <button
            onClick={openChat}
            className="mt-7 cursor-pointer rounded-full bg-brand-green-dark px-7 py-3.5 font-heading font-bold uppercase tracking-[0.08em] text-white transition-colors hover:bg-brand-blue-dark"
          >
            {c.ctaButton}
          </button>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="font-heading text-3xl font-bold text-brand-blue sm:text-4xl">{c.faqTitle}</h2>
        <dl className="mt-8 divide-y divide-black/10">
          {faq.map(({ q, a }) => (
            <div key={q} className="py-5">
              <dt className="font-heading font-bold text-brand-blue">{q}</dt>
              <dd className="mt-2 leading-relaxed text-charcoal/75">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <CtaBand />
    </>
  );
}
