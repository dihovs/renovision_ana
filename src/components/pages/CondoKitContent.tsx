"use client";

import Link from "@/components/ui/LocaleLink";
import CtaBand from "@/components/home/CtaBand";
import CondoKitForm from "@/components/kit/CondoKitForm";
import { useLanguage } from "@/i18n/LanguageProvider";
import { IconCheckCircle, IconPhone } from "@/components/ui/icons";
import { HYDRO_PHONE, HYDRO_PHONE_TEL, kitFaq, kitPhases, kitPhotos, kitSources } from "@/lib/condoKit";

/**
 * Landing page for the free condo water damage kit, /trousse-degat-eau.
 *
 * The first four steps are here in full, with no email asked: a person with
 * water on the floor needs them now, and Google needs something to read. The
 * email buys the working part: the fillable letters, the photo list, the log.
 */
const copy = {
  fr: {
    eyebrow: "Trousse gratuite · Condo",
    title: "Dégât d'eau en condo : quoi faire, qui aviser, quoi écrire",
    intro:
      "Une trousse à garder sur votre téléphone, avec les gestes des 24 premières heures, les photos à prendre et les lettres prêtes à envoyer au syndicat et à votre assureur.",
    points: [
      "Quatre lettres et messages qui se remplissent tout seuls",
      "Ce que vous y écrivez reste sur votre appareil",
      "En français et en anglais",
    ],
    urgentLink: "Ça coule en ce moment? Voyez les 4 premiers gestes",
    stepsTitle: "Les 4 premiers gestes",
    stepsIntro: "À lire tout de suite, sans donner votre courriel.",
    hydro: "Hydro-Québec, coupure à distance",
    insideTitle: "Ce qu'il y a dans la trousse",
    insideIntro: "Pensée pour un téléphone, et facile à imprimer.",
    cards: {
      letters: {
        title: "4 lettres et messages",
        desc: "Entrez vos informations une fois. Elles se placent dans l'avis au syndicat, la déclaration à l'assureur, le message au voisin et le suivi.",
        paperTitle: "Avis de dégât d'eau, unité 304",
        lines: [
          "Pouvez-vous me confirmer par écrit que vous avez reçu cet avis;",
          "me dire si l'assureur du syndicat a été avisé;",
          "me dire qui s'occupe de l'assèchement et quand l'équipe passera.",
        ],
      },
      photos: { title: "La liste des photos", desc: "12 photos à cocher, de la vue d'ensemble aux numéros de série." },
      hours: { title: "Les 24 premières heures", desc: "11 gestes dans l'ordre, du premier au dernier de la journée." },
      log: {
        title: "Un journal du sinistre",
        desc: "Chaque appel, chaque visite et chaque dépense, avec la date.",
        rows: [
          ["9 h 10", "Appel au gestionnaire"],
          ["9 h 40", "Dossier ouvert chez l'assureur"],
          ["11 h 15", "Reçu : ventilateur"],
        ],
      },
    },
    example: "Exemple",
    whoTitle: "Qui aviser, et pourquoi",
    who: [
      {
        name: "Le syndicat",
        why: "Il avise l'assureur de l'immeuble et voit à la réparation des dommages. Avisez-le même si seule votre unité est touchée.",
      },
      {
        name: "Votre assureur",
        why: "Le Code civil demande de déclarer un sinistre dès que vous en avez connaissance. Appelez même si vous n'êtes pas certain de réclamer.",
      },
      {
        name: "Vos voisins",
        why: "Au-dessus pour trouver la source, en dessous parce que l'eau descend. Un message court suffit.",
      },
    ],
    limit:
      "La trousse aide à agir et à documenter. Elle ne dit pas qui paie ni ce que votre police couvre, et ce n'est pas un avis juridique.",
    faqTitle: "Questions fréquentes",
    readTitle: "Pour aller plus loin",
    links: [
      { label: "Dégât d'eau en condo : qui paie au Québec", href: "/blog/condo-water-damage-who-pays" },
      { label: "Ce qui fait avancer une réclamation", href: "/blog/insurance-claim-water-damage-quebec" },
      { label: "Ce que coûte la réparation d'un dégât d'eau", href: "/estimation/water-damage" },
      { label: "Notre service après un dégât d'eau", href: "/services/water-damage" },
    ],
    sourcesTitle: "Nos sources",
    sourcesNote: "Vérifiées le 24 décembre 2026.",
    getKit: "Recevoir la trousse gratuite",
  },
  en: {
    eyebrow: "Free kit · Condo",
    title: "Water Damage in Your Condo: What to Do, Who to Tell, What to Write",
    intro:
      "A kit to keep on your phone, with the steps for the first 24 hours, the photos to take, and letters ready to send to the syndicate and your insurer.",
    points: [
      "Four letters and messages that fill themselves in",
      "What you type in them stays on your device",
      "In English and French",
    ],
    urgentLink: "Water running right now? See the first 4 steps",
    stepsTitle: "The first 4 steps",
    stepsIntro: "Read them now, no email needed.",
    hydro: "Hydro-Québec, remote shut-off",
    insideTitle: "What's in the kit",
    insideIntro: "Made for a phone, and easy to print.",
    cards: {
      letters: {
        title: "4 letters and messages",
        desc: "Type your details once. They go into the notice to the syndicate, the report to your insurer, the message to your neighbour and the follow-up.",
        paperTitle: "Notice of water damage, unit 304",
        lines: [
          "Could you please confirm in writing that you received this notice;",
          "tell me whether the syndicate's insurer has been notified;",
          "tell me who is handling the drying and when the crew is coming.",
        ],
      },
      photos: { title: "The photo list", desc: "12 photos to tick off, from the wide view to the serial numbers." },
      hours: { title: "The first 24 hours", desc: "11 steps in order, from the first minute to the end of the day." },
      log: {
        title: "A damage log",
        desc: "Every call, every visit and every expense, with its date.",
        rows: [
          ["9:10 AM", "Called the manager"],
          ["9:40 AM", "Claim opened with insurer"],
          ["11:15 AM", "Receipt: fan"],
        ],
      },
    },
    example: "Example",
    whoTitle: "Who to tell, and why",
    who: [
      {
        name: "The syndicate",
        why: "It tells the building's insurer and sees that the damage is repaired. Tell them even if only your unit is wet.",
      },
      {
        name: "Your own insurer",
        why: "The Civil Code asks you to declare a loss as soon as you know about it. Call even if you're not sure you'll claim.",
      },
      {
        name: "Your neighbours",
        why: "Upstairs to find the source, downstairs because water travels down. A short message is enough.",
      },
    ],
    limit:
      "The kit helps you act and keep records. It doesn't say who pays or what your policy covers, and it is not legal advice.",
    faqTitle: "Frequently asked questions",
    readTitle: "Read next",
    links: [
      { label: "Condo water damage: who pays in Quebec", href: "/blog/condo-water-damage-who-pays" },
      { label: "What actually moves an insurance claim", href: "/blog/insurance-claim-water-damage-quebec" },
      { label: "What water damage repair costs", href: "/estimation/water-damage" },
      { label: "Our water damage service", href: "/services/water-damage" },
    ],
    sourcesTitle: "Our sources",
    sourcesNote: "Checked on December 24, 2026.",
    getKit: "Get the free kit",
  },
} as const;

const paper = "rounded-lg bg-white p-5 shadow-md ring-1 ring-black/10";

function TickRow({ done, children }: { done?: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <span
        aria-hidden
        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] leading-none font-bold ${
          done ? "border-brand-green-dark bg-brand-green-dark text-white" : "border-black/30"
        }`}
      >
        {done ? "✓" : ""}
      </span>
      <span>{children}</span>
    </li>
  );
}

export default function CondoKitContent() {
  const { locale } = useLanguage();
  const c = copy[locale];
  const phases = kitPhases[locale];
  const firstSteps = [...phases[0].steps, ...phases[1].steps];
  const photoSample = kitPhotos[locale].flatMap((g) => g.items).slice(0, 4);
  const hourSample = phases.flatMap((p) => p.steps).slice(0, 5);

  return (
    <>
      <section className="bg-gradient-to-b from-brand-blue-light to-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start lg:gap-16 lg:px-8 lg:pt-20 lg:pb-24">
          <div className="lg:pt-6">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-green-dark">{c.eyebrow}</p>
            <h1 className="mt-3 font-heading text-3xl leading-tight font-extrabold text-balance text-brand-blue sm:text-5xl">
              {c.title}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-charcoal/80">{c.intro}</p>
            <ul className="mt-6 hidden space-y-3 sm:block">
              {c.points.map((p) => (
                <li key={p} className="flex items-start gap-3 text-base text-charcoal/85">
                  <IconCheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand-green-dark" />
                  {p}
                </li>
              ))}
            </ul>
            <a
              href="#gestes"
              className="mt-6 inline-block text-base font-bold text-brand-blue underline underline-offset-4 hover:text-brand-blue-dark"
            >
              {c.urgentLink}
            </a>
          </div>
          <div id="trousse" data-estimate-cta className="scroll-mt-28">
            <CondoKitForm />
          </div>
        </div>
      </section>

      <section id="gestes" className="mx-auto max-w-5xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="font-heading text-3xl font-bold text-brand-blue sm:text-4xl">{c.stepsTitle}</h2>
        <p className="mt-3 text-charcoal/75">{c.stepsIntro}</p>
        <ol className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-2">
          {firstSteps.map((step, i) => (
            <li key={step.id} className="flex gap-4">
              <span
                aria-hidden
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-blue font-heading text-lg font-bold text-white"
              >
                {i + 1}
              </span>
              <div>
                <h3 className="font-heading text-lg font-bold text-brand-blue">{step.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-charcoal/80">{step.desc}</p>
                {step.id === "safe" && (
                  <a
                    href={`tel:${HYDRO_PHONE_TEL}`}
                    className="mt-3 inline-flex items-center gap-2 rounded-full border-2 border-brand-blue px-4 py-2 text-sm font-bold text-brand-blue hover:bg-brand-blue-light"
                  >
                    <IconPhone className="h-4 w-4" />
                    <span>
                      {c.hydro} · <span className="whitespace-nowrap">{HYDRO_PHONE}</span>
                    </span>
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-brand-blue-light/50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-3xl font-bold text-brand-blue sm:text-4xl">{c.insideTitle}</h2>
          <p className="mt-3 text-charcoal/75">{c.insideIntro}</p>

          <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div aria-hidden className={`${paper} h-64 overflow-hidden text-xs leading-relaxed text-charcoal/80`}>
                <p className="text-[11px] font-bold text-charcoal/60">{c.example}</p>
                <p className="mt-1 text-sm font-bold text-charcoal">{c.cards.letters.paperTitle}</p>
                <ol className="mt-3 list-decimal space-y-2 pl-4">
                  {c.cards.letters.lines.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ol>
              </div>
              <h3 className="mt-5 font-heading text-lg font-bold text-brand-blue">{c.cards.letters.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-charcoal/75">{c.cards.letters.desc}</p>
            </div>

            <div>
              <div aria-hidden className={`${paper} h-64 overflow-hidden`}>
                <ul className="space-y-3 text-xs leading-relaxed text-charcoal/80">
                  {photoSample.map((item, i) => (
                    <TickRow key={item.id} done={i < 2}>
                      {item.text}
                    </TickRow>
                  ))}
                </ul>
              </div>
              <h3 className="mt-5 font-heading text-lg font-bold text-brand-blue">{c.cards.photos.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-charcoal/75">{c.cards.photos.desc}</p>
            </div>

            <div>
              <div aria-hidden className={`${paper} h-64 overflow-hidden`}>
                <ul className="space-y-3 text-xs leading-relaxed text-charcoal/80">
                  {hourSample.map((step, i) => (
                    <TickRow key={step.id} done={i < 3}>
                      {step.title}
                    </TickRow>
                  ))}
                </ul>
              </div>
              <h3 className="mt-5 font-heading text-lg font-bold text-brand-blue">{c.cards.hours.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-charcoal/75">{c.cards.hours.desc}</p>
            </div>

            <div>
              <div aria-hidden className={`${paper} h-64 overflow-hidden text-xs text-charcoal/80`}>
                <p className="text-[11px] font-bold text-charcoal/60">{c.example}</p>
                <dl className="mt-2 divide-y divide-black/10">
                  {c.cards.log.rows.map(([time, what]) => (
                    <div key={time} className="py-2.5">
                      <dt className="font-bold text-brand-blue">{time}</dt>
                      <dd className="mt-0.5">{what}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <h3 className="mt-5 font-heading text-lg font-bold text-brand-blue">{c.cards.log.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-charcoal/75">{c.cards.log.desc}</p>
            </div>
          </div>

          <a
            href="#trousse"
            className="mt-12 inline-block rounded-full bg-brand-green-dark px-7 py-4 text-center font-heading font-bold uppercase tracking-[0.08em] text-white transition-colors hover:bg-brand-green"
          >
            {c.getKit}
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <h2 className="font-heading text-3xl font-bold text-brand-blue sm:text-4xl">{c.whoTitle}</h2>
        <dl className="mt-8 grid gap-8 md:grid-cols-3">
          {c.who.map((w) => (
            <div key={w.name} className="border-t-4 border-brand-green pt-4">
              <dt className="font-heading text-lg font-bold text-brand-blue">{w.name}</dt>
              <dd className="mt-2 text-base leading-relaxed text-charcoal/80">{w.why}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-10 max-w-3xl text-sm leading-relaxed text-charcoal/70">{c.limit}</p>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <h2 className="font-heading text-3xl font-bold text-brand-blue sm:text-4xl">{c.faqTitle}</h2>
        <dl className="mt-8 space-y-6">
          {kitFaq[locale].map((item) => (
            <div key={item.question} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
              <dt className="font-heading text-base font-bold text-brand-blue">{item.question}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-charcoal/75">{item.answer}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-14 font-heading text-xl font-bold text-brand-blue">{c.readTitle}</h2>
        <ul className="mt-4 space-y-3">
          {c.links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="text-base font-medium text-brand-green-dark underline-offset-4 hover:underline">
                {l.label} <span aria-hidden>&rsaquo;</span>
              </Link>
            </li>
          ))}
        </ul>

        <h2 className="mt-12 font-heading text-base font-bold text-charcoal">{c.sourcesTitle}</h2>
        <p className="mt-1 text-sm text-charcoal/65">{c.sourcesNote}</p>
        <ul className="mt-3 space-y-1.5 text-sm">
          {kitSources[locale].map((s) => (
            <li key={s.href}>
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-charcoal/75 underline underline-offset-2 hover:text-brand-blue"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <CtaBand />
    </>
  );
}
