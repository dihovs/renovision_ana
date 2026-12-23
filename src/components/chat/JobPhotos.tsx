"use client";

import Image from "next/image";
import { useLanguage } from "@/i18n/LanguageProvider";
import { getJobPhoto, realPriceText } from "@/lib/jobPhotos";

const copy = {
  en: { intro: "One of our own jobs", before: "Before", after: "After" },
  fr: { intro: "Un de nos projets", before: "Avant", after: "Après" },
};

/** A real before and after, in the chat, beside the estimate it resembles. */
export default function JobPhotos({ id }: { id: string }) {
  const { locale } = useLanguage();
  const job = getJobPhoto(id);
  if (!job) return null;
  const c = copy[locale];
  const title = job.title[locale];

  return (
    <figure className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm">
      <div className="grid grid-cols-2 gap-0.5">
        {(["before", "after"] as const).map((side) => (
          <div key={side} className="relative aspect-[4/5]">
            <Image
              src={job[side]}
              alt={`${c[side]}${locale === "fr" ? " : " : ": "}${title}`}
              fill
              sizes="(min-width: 640px) 320px, 50vw"
              className="object-cover"
            />
            <span
              className={`absolute left-2 top-2 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white ${
                side === "before" ? "bg-charcoal/80" : "bg-brand-green"
              }`}
            >
              {c[side]}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="px-3.5 py-2.5 text-sm leading-snug text-charcoal">
        <span className="block text-[11px] font-medium text-charcoal/70">{c.intro}</span>
        <span className="font-bold">{title}</span>
        {job.price && <span className="mt-1 block">{realPriceText(job.price, locale)}</span>}
      </figcaption>
    </figure>
  );
}
