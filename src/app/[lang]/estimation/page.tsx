import EstimatorContent from "@/components/pages/EstimatorContent";
import { HOME_LABEL, breadcrumbJsonLd, localizedMetadata } from "@/lib/seo";
import { estimatorFaqEn, estimatorFaqFr } from "@/lib/estimatorFaq";
import { toLocale } from "@/i18n/routing";

// French keeps the question-style title that matches « combien coûte
// rénovation Laval » searches. The English title names the cities, because the
// English H1 alone ("Free Online Renovation Estimate…") is too generic to rank.
export const generateMetadata = localizedMetadata({
  path: "/estimation",
  fr: {
    title: "Combien coûte votre rénovation à Laval?",
    description:
      "Estimation gratuite et détaillée pour cuisine, salle de bain, sous-sol, planchers ou dégât d'eau à Laval et Montréal — un prix par poste, en quelques minutes.",
  },
  en: {
    title: "Free Renovation Cost Estimate in Laval & Montreal",
    description:
      "Price your Laval or Montreal renovation line by line, from the price list our crews work from. A detailed range in minutes: free, no forms, no email.",
  },
});

// FAQPage schema built from the same arrays EstimatorContent renders, in the
// language the page is served in. A past bug on the service-area pages came
// from building FAQ schema off English copy while French was what Google
// actually indexed; now that English has its own URL, each side needs its own
// markup. See src/app/[lang]/service-areas/[area]/page.tsx for the pattern
// this mirrors.
const FAQ = { fr: estimatorFaqFr, en: estimatorFaqEn };

export default async function EstimationPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const locale = toLocale((await params).lang);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        mainEntity: FAQ[locale].map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
      breadcrumbJsonLd(locale, [
        { name: HOME_LABEL[locale], path: "/" },
        { name: locale === "fr" ? "Estimation" : "Free Estimate", path: "/estimation" },
      ]),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <EstimatorContent />
    </>
  );
}
