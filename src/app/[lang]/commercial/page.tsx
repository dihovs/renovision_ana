import CommercialContent from "@/components/pages/CommercialContent";
import { localizedMetadata } from "@/lib/seo";

export const generateMetadata = localizedMetadata({
  path: "/commercial",
  fr: {
    title: "Rénovation pour gestionnaires immobiliers à Montréal",
    description:
      "Remise en état rapide de logements, un seul point de contact, documentation prête pour l'assureur, à Laval et Montréal.",
  },
  en: {
    title: "Renovations for Property Managers in Laval & Montreal",
    description:
      "Renovation partner for property managers in Laval and Montreal: fast unit turnovers, one contact for all trades, and insurer-ready documentation.",
  },
});

export default function CommercialPage() {
  return <CommercialContent />;
}
