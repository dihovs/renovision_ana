import RenovationPricesContent from "@/components/pages/RenovationPricesContent";
import { HOME_LABEL, breadcrumbJsonLd, localizedMetadata } from "@/lib/seo";
import { toLocale } from "@/i18n/routing";
import {
  RENOVATION_PRICES_PATH,
  renovationPrices,
  renovationPricesFaq,
  smallRepairRate,
  waterDamagePrices,
} from "@/lib/renovationPrices";

/**
 * Usual price ranges for common jobs, on one page. Everything is computed
 * here, on the server, from the estimator's price book and handed to the
 * client component as plain strings (see src/lib/renovationPrices.ts).
 */
export const generateMetadata = localizedMetadata({
  path: RENOVATION_PRICES_PATH,
  fr: {
    title: "Prix de rénovation à Laval : salle de bain, sous-sol (2027)",
    description:
      "Nos fourchettes de prix à Laval et Montréal pour une salle de bain, un sous-sol, une cuisine, un plancher ou la peinture, avec les matériaux inclus et à acheter.",
  },
  en: {
    title: "Renovation Prices in Laval: Bathroom, Basement (2027)",
    description:
      "Our price ranges in Laval and Montreal for a bathroom, basement, kitchen, floor or painting, with the materials that are included and the ones you buy.",
  },
});

export default async function RenovationPricesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const locale = toLocale((await params).lang);
  const faq = renovationPricesFaq(locale);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
      breadcrumbJsonLd(locale, [
        { name: HOME_LABEL[locale], path: "/" },
        { name: locale === "fr" ? "Estimation" : "Free Estimate", path: "/estimation" },
        {
          name: locale === "fr" ? "Prix de rénovation" : "Renovation prices",
          path: RENOVATION_PRICES_PATH,
        },
      ]),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <RenovationPricesContent
        jobs={renovationPrices(locale)}
        waterDamage={waterDamagePrices(locale)}
        repair={smallRepairRate(locale)}
        faq={faq}
      />
    </>
  );
}
