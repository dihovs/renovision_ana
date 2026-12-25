import CondoKitContent from "@/components/pages/CondoKitContent";
import { KIT_PATH, kitFaq } from "@/lib/condoKit";
import { HOME_LABEL, breadcrumbJsonLd, localizedMetadata } from "@/lib/seo";
import { toLocale } from "@/i18n/routing";

/**
 * Free condo water damage kit: the public page. Picks up the searches our
 * most-read article already appears for (« dégât d'eau quoi faire syndicat
 * copropriété ») with something to do rather than something to read. One slug
 * for both languages, like the rest of the site.
 */
export const generateMetadata = localizedMetadata({
  path: KIT_PATH,
  fr: {
    title: "Dégât d'eau en condo : quoi faire + lettres modèles",
    description:
      "Trousse gratuite pour un dégât d'eau en condo au Québec : quoi faire dans les 24 heures, photos à prendre, lettres prêtes pour le syndicat et l'assureur.",
  },
  en: {
    title: "Condo Water Damage: What to Do + Free Letters",
    description:
      "Free kit for water damage in a Quebec condo: what to do in the first 24 hours, which photos to take, and letters ready for the syndicate and your insurer.",
  },
});

export default async function CondoKitPage({ params }: { params: Promise<{ lang: string }> }) {
  const locale = toLocale((await params).lang);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      // Same array the page renders: FAQ markup must match what is on screen.
      {
        "@type": "FAQPage",
        mainEntity: kitFaq[locale].map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
      breadcrumbJsonLd(locale, [
        { name: HOME_LABEL[locale], path: "/" },
        { name: locale === "fr" ? "Trousse dégât d'eau en condo" : "Condo water damage kit", path: KIT_PATH },
      ]),
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <CondoKitContent />
    </>
  );
}
