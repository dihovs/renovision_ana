import WaterDamageCostContent from "@/components/pages/WaterDamageCostContent";
import { HOME_LABEL, breadcrumbJsonLd, localizedMetadata, serviceJsonLd } from "@/lib/seo";
import { toLocale } from "@/i18n/routing";
import {
  WATER_DAMAGE_COST_PATH,
  waterDamageCostFaq,
  waterDamageExamples,
  waterDamageRates,
} from "@/lib/waterDamageCost";

/**
 * Water damage repair cost — the first per-renovation cost page under
 * /estimation. Targets « coût réparation dégât d'eau Laval » / "water damage
 * repair cost Laval". The rates and examples are computed here, on the
 * server, from the estimator's price book and handed to the client component
 * as plain strings — see src/lib/waterDamageCost.ts.
 */
export const generateMetadata = localizedMetadata({
  path: WATER_DAMAGE_COST_PATH,
  fr: {
    title: "Coût de réparation d'un dégât d'eau à Laval (prix 2027)",
    description:
      "Combien coûte la réparation d'un dégât d'eau à Laval et Montréal : nos vrais tarifs, trois exemples chiffrés et une estimation gratuite en ligne, sans courriel.",
  },
  en: {
    title: "Water Damage Repair Cost in Laval & Montreal (2027)",
    description:
      "What water damage repair costs in Laval and Montreal: our real rates, three priced examples, and a free online estimate with no email required.",
  },
});

const schema = {
  path: WATER_DAMAGE_COST_PATH,
  fr: {
    name: "Estimation du coût de réparation après dégât d'eau",
    serviceType: "Réparation après dégât d'eau",
    description:
      "Assèchement, démolition et reconstruction après un dégât d'eau à Laval et Montréal, avec estimation gratuite en ligne calculée sur notre liste de prix.",
  },
  en: {
    name: "Water Damage Repair Cost Estimate",
    serviceType: "Water Damage Repair",
    description:
      "Drying, demolition and rebuilding after water damage in Laval and Montreal, with a free online estimate calculated from our price list.",
  },
};

export default async function WaterDamageCostPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const locale = toLocale((await params).lang);
  const faq = waterDamageCostFaq[locale];
  const service = serviceJsonLd(locale, {
    ...schema,
    // Same array the page renders, mapped to the shape serviceJsonLd takes.
    faq: faq.map(({ q, a }) => ({ question: q, answer: a })),
  });
  const jsonLd = {
    ...service,
    "@graph": [
      // serviceJsonLd adds a Services › page trail; this page lives under
      // /estimation, so swap it for the trail the page actually sits in.
      ...service["@graph"].filter((node) => node["@type"] !== "BreadcrumbList"),
      breadcrumbJsonLd(locale, [
        { name: HOME_LABEL[locale], path: "/" },
        { name: locale === "fr" ? "Estimation" : "Free Estimate", path: "/estimation" },
        {
          name: locale === "fr" ? "Coût d'un dégât d'eau" : "Water damage repair cost",
          path: WATER_DAMAGE_COST_PATH,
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
      <WaterDamageCostContent
        rates={waterDamageRates(locale)}
        examples={waterDamageExamples(locale)}
        faq={faq}
      />
    </>
  );
}
