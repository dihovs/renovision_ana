import type { Metadata } from "next";
import CondoKitTool from "@/components/kit/CondoKitTool";
import { KIT_OPEN_PATH } from "@/lib/condoKit";
import { buildMetadata } from "@/lib/seo";
import { toLocale } from "@/i18n/routing";

/**
 * The kit itself. Kept out of Google and out of the sitemap: people reach it
 * from the form or from the link in their email. The link is not a secret and
 * doesn't need to be, since the page holds nobody's details.
 */
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const locale = toLocale((await params).lang);
  return {
    ...buildMetadata({
      locale,
      path: KIT_OPEN_PATH,
      title: locale === "fr" ? "Votre trousse dégât d'eau en condo" : "Your condo water damage kit",
      description:
        locale === "fr"
          ? "Gestes, photos, journal et lettres pour un dégât d'eau en condo."
          : "Steps, photos, log and letters for water damage in a condo.",
    }),
    robots: { index: false, follow: true },
  };
}

export default function CondoKitOpenPage() {
  return <CondoKitTool />;
}
