"use client";

import { useState } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";
import {
  KIT_LETTERS,
  buildKitLetter,
  kitBlanks,
  kitPhases,
  kitPhotos,
  kitSources,
  type KitField,
  type KitLetterId,
} from "@/lib/condoKit";
import { clearKit, updateKit, useKit, type KitLogKind } from "@/lib/condoKitStore";
import { SITE_EMAIL, SITE_PHONE, SITE_PHONE_TEL } from "@/lib/constants";

/**
 * The kit itself, /trousse-degat-eau/kit: a working page, not an article.
 * Ticks, log and letter details stay in this browser (condoKitStore).
 */

const copy = {
  fr: {
    title: "Votre trousse dégât d'eau en condo",
    intro: "Cochez, notez et envoyez. Tout ce que vous écrivez ici reste sur cet appareil.",
    print: "Imprimer ou enregistrer en PDF",
    nav: [
      { href: "#24h", label: "24 heures" },
      { href: "#lettres", label: "Lettres" },
      { href: "#photos", label: "Photos" },
      { href: "#journal", label: "Journal" },
    ],
    navLabel: "Parties de la trousse",
    stepsTitle: "Les 24 premières heures",
    done: (n: number, total: number) => `${n} sur ${total} faits`,
    lettersTitle: "Les lettres",
    lettersIntro: "Remplissez ce que vous savez. Les quatre textes se mettent à jour pendant que vous écrivez.",
    fields: {
      name: "Votre nom",
      unit: "Numéro d'unité",
      address: "Adresse de l'immeuble",
      phone: "Votre téléphone",
      email: "Votre courriel",
      date: "Date du constat",
      time: "Heure du constat",
      rooms: "Pièces touchées",
      source: "D'où l'eau semble venir",
      syndicate: "Syndicat ou gestionnaire",
      insurer: "Votre assureur",
      policy: "Numéro de police",
    },
    hints: {
      rooms: "Ex. : cuisine, corridor, plafond du salon",
      source: "Ex. : du plafond de la cuisine",
    },
    letterNames: {
      syndicate: "1. Avis au syndicat",
      insurer: "2. Déclaration à l'assureur",
      neighbour: "3. Message au voisin",
      followup: "4. Suivi au syndicat",
    },
    letterHelp: {
      syndicate: "À envoyer le jour même, après votre appel.",
      insurer: "À envoyer à votre assureur ou à votre courtier, après votre appel.",
      neighbour: "Un texto ou un mot sous la porte, au-dessus et en dessous.",
      followup: "Si le syndicat n'a pas répondu après un jour ou deux.",
    },
    subject: "Objet :",
    copyBtn: "Copier le texte",
    copied: "Copié",
    copyFailed: "La copie n'a pas fonctionné. Sélectionnez le texte ci-dessus à la main.",
    mail: "Ouvrir dans mon courriel",
    sms: "Ouvrir dans mes textos",
    blanks: (n: number) => (n === 1 ? "Il reste 1 information à remplir." : `Il reste ${n} informations à remplir.`),
    photosTitle: "Les photos à prendre",
    photosIntro: "Commencez par la vue d'ensemble, puis approchez-vous. Seulement si c'est sans danger.",
    logTitle: "Votre journal",
    logIntro: "Notez tout, avec la date et le nom de la personne. Gardez vos reçus au même endroit.",
    kinds: { call: "Appel", visit: "Visite", photo: "Photos", expense: "Dépense", other: "Autre" },
    kindLabel: "Type",
    whenLabel: "Quand",
    noteLabel: "Ce qui s'est passé, et avec qui",
    amountLabel: "Montant ($)",
    add: "Ajouter au journal",
    remove: "Retirer cette ligne",
    empty: "Rien pour l'instant. Commencez par l'appel au syndicat.",
    total: "Total des dépenses :",
    helpTitle: "Besoin de bras?",
    help: "Nous asséchons, nous documentons et nous réparons, à Laval et à Montréal. En semaine, de 9 h à 17 h.",
    callBtn: "Appeler",
    writeBtn: "Nous écrire",
    clear: "Tout effacer de cet appareil",
    clearConfirm: "Effacer vos lettres, vos coches et votre journal?",
    clearYes: "Oui, tout effacer",
    clearNo: "Garder",
    legal:
      "Cette trousse aide à agir et à documenter. Elle ne dit pas qui paie ni ce que votre police couvre, et ce n'est pas un avis juridique. Pour ces questions, parlez à votre assureur, à un avocat ou à un notaire.",
    sources: "Sources, vérifiées le 24 décembre 2026",
  },
  en: {
    title: "Your condo water damage kit",
    intro: "Tick, write and send. Everything you type here stays on this device.",
    print: "Print or save as PDF",
    nav: [
      { href: "#24h", label: "24 hours" },
      { href: "#lettres", label: "Letters" },
      { href: "#photos", label: "Photos" },
      { href: "#journal", label: "Log" },
    ],
    navLabel: "Parts of the kit",
    stepsTitle: "The first 24 hours",
    done: (n: number, total: number) => `${n} of ${total} done`,
    lettersTitle: "The letters",
    lettersIntro: "Fill in what you know. All four texts update as you type.",
    fields: {
      name: "Your name",
      unit: "Unit number",
      address: "Building address",
      phone: "Your phone",
      email: "Your email",
      date: "Date you noticed it",
      time: "Time you noticed it",
      rooms: "Rooms affected",
      source: "Where the water seems to come from",
      syndicate: "Syndicate or manager",
      insurer: "Your insurer",
      policy: "Policy number",
    },
    hints: {
      rooms: "E.g. kitchen, hallway, living room ceiling",
      source: "E.g. from the kitchen ceiling",
    },
    letterNames: {
      syndicate: "1. Notice to the syndicate",
      insurer: "2. Report to your insurer",
      neighbour: "3. Message to the neighbour",
      followup: "4. Follow-up to the syndicate",
    },
    letterHelp: {
      syndicate: "Send it the same day, after you call.",
      insurer: "Send it to your insurer or broker, after you call.",
      neighbour: "A text or a note under the door, upstairs and downstairs.",
      followup: "If the syndicate hasn't answered after a day or two.",
    },
    subject: "Subject:",
    copyBtn: "Copy the text",
    copied: "Copied",
    copyFailed: "Copying didn't work. Select the text above by hand.",
    mail: "Open in my email",
    sms: "Open in my messages",
    blanks: (n: number) => (n === 1 ? "1 detail left to fill in." : `${n} details left to fill in.`),
    photosTitle: "The photos to take",
    photosIntro: "Start with the wide view, then get closer. Only where it's safe.",
    logTitle: "Your log",
    logIntro: "Write everything down, with the date and the person's name. Keep your receipts in one place.",
    kinds: { call: "Call", visit: "Visit", photo: "Photos", expense: "Expense", other: "Other" },
    kindLabel: "Type",
    whenLabel: "When",
    noteLabel: "What happened, and with whom",
    amountLabel: "Amount ($)",
    add: "Add to the log",
    remove: "Remove this line",
    empty: "Nothing yet. Start with your call to the syndicate.",
    total: "Total expenses:",
    helpTitle: "Need hands?",
    help: "We dry, document and repair, in Laval and Montreal. Weekdays, 9 AM to 5 PM.",
    callBtn: "Call",
    writeBtn: "Write to us",
    clear: "Erase everything from this device",
    clearConfirm: "Erase your letters, ticks and log?",
    clearYes: "Yes, erase it all",
    clearNo: "Keep it",
    legal:
      "This kit helps you act and keep records. It doesn't say who pays or what your policy covers, and it is not legal advice. For those questions, talk to your insurer, a lawyer or a notary.",
    sources: "Sources, checked on December 24, 2026",
  },
} as const;

const FIELD_ORDER: { key: KitField; type?: string; autoComplete?: string; wide?: boolean }[] = [
  { key: "name", autoComplete: "name" },
  { key: "unit" },
  { key: "address", autoComplete: "street-address", wide: true },
  { key: "phone", type: "tel", autoComplete: "tel" },
  { key: "email", type: "email", autoComplete: "email" },
  { key: "date", type: "date" },
  { key: "time", type: "time" },
  { key: "rooms", wide: true },
  { key: "source", wide: true },
  { key: "syndicate" },
  { key: "insurer" },
  { key: "policy" },
];

const inputClass =
  "mt-1.5 w-full min-w-0 rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-base outline-none transition-colors focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20";
const primary =
  "cursor-pointer rounded-full bg-brand-green-dark px-6 py-3 text-center font-heading text-sm font-bold text-white transition-colors hover:bg-brand-green";
const secondary =
  "cursor-pointer rounded-full border-2 border-brand-blue px-6 py-2.5 text-center font-heading text-sm font-bold text-brand-blue transition-colors hover:bg-brand-blue-light";
const h2 = "font-heading text-2xl font-bold text-brand-blue sm:text-3xl";

/** Local wall clock, in the shape a datetime-local input wants. */
function nowLocal(): string {
  const d = new Date();
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
}

function formatWhen(at: string, locale: "fr" | "en"): string {
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return at;
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-CA" : "en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

function parseAmount(value: string | undefined): number {
  const n = Number((value ?? "").replace(/\s|\$/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

/** The letter as text, with whatever is still blank marked. */
function LetterText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\[[^\]]+\])/).map((part, i) =>
        /^\[[^\]]+\]$/.test(part) ? (
          <mark key={i} className="rounded bg-amber-100 px-0.5 text-amber-900">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

function Tick({ id, ticks, children }: { id: string; ticks: string[]; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3.5">
      <input
        type="checkbox"
        checked={ticks.includes(id)}
        onChange={(e) => {
          const on = e.target.checked;
          updateKit((k) => ({ ...k, ticks: on ? [...k.ticks, id] : k.ticks.filter((t) => t !== id) }));
        }}
        className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer accent-brand-green-dark"
      />
      <span className="min-w-0">{children}</span>
    </label>
  );
}

export default function CondoKitTool() {
  const { locale } = useLanguage();
  const c = copy[locale];
  const kit = useKit();

  const phases = kitPhases[locale];
  const steps = phases.flatMap((p) => p.steps);
  const photos = kitPhotos[locale].flatMap((g) => g.items);
  const countDone = (ids: { id: string }[]) => ids.filter((s) => kit.ticks.includes(s.id)).length;

  const [active, setActive] = useState<KitLetterId>("syndicate");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [confirmClear, setConfirmClear] = useState(false);

  const letter = buildKitLetter(active, kit.fields, locale);
  const blanksLeft = Object.values(kitBlanks[locale]).filter((b) => letter.body.includes(b)).length;
  const isText = active === "neighbour";

  async function copyLetter() {
    try {
      await navigator.clipboard.writeText(isText ? letter.body : `${c.subject} ${letter.subject}\n\n${letter.body}`);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  const [kind, setKind] = useState<KitLogKind>("call");
  const [when, setWhen] = useState("");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");

  function addEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    const entry = {
      id: crypto.randomUUID(),
      at: when || nowLocal(),
      kind,
      note: note.trim(),
      ...(kind === "expense" && amount.trim() ? { amount: amount.trim() } : {}),
    };
    updateKit((k) => ({ ...k, log: [...k.log, entry].sort((a, b) => a.at.localeCompare(b.at)) }));
    setNote("");
    setAmount("");
    setWhen("");
  }

  const total = kit.log.reduce((sum, e) => sum + parseAmount(e.amount), 0);
  const money = (n: number) =>
    new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", { style: "currency", currency: "CAD" }).format(n);

  return (
    // data-estimate-cta keeps the floating estimate button off this page: it
    // would sit on top of the letters and the log.
    <div data-kit data-estimate-cta className="mx-auto max-w-3xl px-4 pt-10 pb-20 sm:px-6 print:max-w-none print:p-0">
      <h1 className="font-heading text-3xl font-extrabold text-balance text-brand-blue sm:text-4xl">{c.title}</h1>
      <p className="mt-3 text-lg leading-relaxed text-charcoal/80 print:hidden">{c.intro}</p>
      <button type="button" onClick={() => window.print()} className={`${secondary} mt-5 print:hidden`}>
        {c.print}
      </button>

      <nav
        aria-label={c.navLabel}
        className="sticky top-0 z-20 -mx-4 mt-8 border-y border-black/10 bg-white px-4 py-2.5 sm:-mx-6 sm:px-6 print:hidden"
      >
        <ul className="flex justify-between gap-1 sm:justify-start sm:gap-6">
          {c.nav.map((n) => (
            <li key={n.href}>
              <a
                href={n.href}
                className="block rounded-md px-2 py-1.5 text-sm font-bold text-brand-blue hover:bg-brand-blue-light"
              >
                {n.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* ---------- 24 hours ---------- */}
      <section id="24h" className="scroll-mt-20 pt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className={h2}>{c.stepsTitle}</h2>
          <p className="text-sm font-semibold text-charcoal/65 print:hidden">{c.done(countDone(steps), steps.length)}</p>
        </div>
        {phases.map((phase) => (
          <div key={phase.id} className="mt-8">
            <h3 className="inline-block rounded-full bg-brand-blue px-4 py-1.5 font-heading text-sm font-bold text-white print:break-after-avoid print:border print:border-black print:text-black">
              {phase.when}
            </h3>
            <ul className="mt-5 space-y-6">
              {phase.steps.map((step) => (
                <li key={step.id} className="break-inside-avoid">
                  <Tick id={step.id} ticks={kit.ticks}>
                    <span className="block font-heading text-lg leading-snug font-bold text-charcoal">{step.title}</span>
                    <span className="mt-1.5 block text-base leading-relaxed text-charcoal/80">{step.desc}</span>
                  </Tick>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {/* ---------- letters ---------- */}
      <section id="lettres" className="scroll-mt-20 pt-16 print:break-before-page print:pt-0">
        <h2 className={h2}>{c.lettersTitle}</h2>
        <p className="mt-2 text-charcoal/75 print:hidden">{c.lettersIntro}</p>

        <div className="mt-6 grid gap-x-4 gap-y-4 sm:grid-cols-2 print:hidden">
          {FIELD_ORDER.map(({ key, type, autoComplete, wide }) => (
            <div key={key} className={wide ? "sm:col-span-2" : ""}>
              <label htmlFor={`kit-${key}`} className="text-sm font-semibold text-charcoal">
                {c.fields[key]}
              </label>
              <input
                id={`kit-${key}`}
                type={type ?? "text"}
                autoComplete={autoComplete ?? "off"}
                placeholder={key === "rooms" || key === "source" ? c.hints[key] : undefined}
                value={kit.fields[key] ?? ""}
                onChange={(e) => {
                  const value = e.target.value;
                  updateKit((k) => ({ ...k, fields: { ...k.fields, [key]: value } }));
                  setCopyState("idle");
                }}
                className={inputClass}
              />
            </div>
          ))}
        </div>

        <div role="group" aria-label={c.lettersTitle} className="mt-8 grid gap-2 sm:grid-cols-2 print:hidden">
          {KIT_LETTERS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={active === id}
              onClick={() => {
                setActive(id);
                setCopyState("idle");
              }}
              className={`cursor-pointer rounded-xl px-4 py-3 text-left text-sm font-bold transition-colors ${
                active === id
                  ? "bg-brand-blue text-white"
                  : "bg-brand-blue-light text-brand-blue-dark hover:bg-brand-blue/15"
              }`}
            >
              {c.letterNames[id]}
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-2xl bg-white p-5 shadow-md ring-1 ring-black/10 sm:p-7 print:hidden">
          <p className="text-sm font-semibold text-charcoal/70">{c.letterHelp[active]}</p>
          {!isText && (
            <p className="mt-4 border-b border-black/10 pb-3 text-base font-semibold text-charcoal">
              {c.subject} <LetterText text={letter.subject} />
            </p>
          )}
          <div className="mt-4 text-base leading-relaxed break-words whitespace-pre-wrap text-charcoal">
            <LetterText text={letter.body} />
          </div>
          {blanksLeft > 0 && <p className="mt-5 text-sm font-semibold text-amber-900">{c.blanks(blanksLeft)}</p>}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={copyLetter} className={primary}>
              {copyState === "copied" ? c.copied : c.copyBtn}
            </button>
            <a
              href={
                isText
                  ? `sms:?&body=${encodeURIComponent(letter.body)}`
                  : `mailto:?subject=${encodeURIComponent(letter.subject)}&body=${encodeURIComponent(letter.body.replace(/\n/g, "\r\n"))}`
              }
              className={secondary}
            >
              {isText ? c.sms : c.mail}
            </a>
          </div>
          <p aria-live="polite" className="mt-3 text-sm font-medium text-red-700 empty:hidden">
            {copyState === "failed" ? c.copyFailed : ""}
          </p>
        </div>

        {/* On paper, all four. */}
        <div className="hidden print:block">
          {KIT_LETTERS.map((id, i) => {
            const l = buildKitLetter(id, kit.fields, locale);
            return (
              <div key={id} className={`pt-6 ${i > 0 ? "break-before-page" : ""}`}>
                <h3 className="text-lg font-bold">{c.letterNames[id]}</h3>
                {id !== "neighbour" && (
                  <p className="mt-3 font-semibold">
                    {c.subject} {l.subject}
                  </p>
                )}
                <div className="mt-3 text-sm leading-relaxed whitespace-pre-wrap">{l.body}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- photos ---------- */}
      <section id="photos" className="scroll-mt-20 pt-16 print:break-before-page print:pt-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className={h2}>{c.photosTitle}</h2>
          <p className="text-sm font-semibold text-charcoal/65 print:hidden">{c.done(countDone(photos), photos.length)}</p>
        </div>
        <p className="mt-2 text-charcoal/75">{c.photosIntro}</p>
        <div className="mt-6 grid gap-8 sm:grid-cols-2">
          {kitPhotos[locale].map((group) => (
            <div key={group.title} className="break-inside-avoid">
              <h3 className="font-heading text-base font-bold text-brand-blue">{group.title}</h3>
              <ul className="mt-3 space-y-3.5">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <Tick id={item.id} ticks={kit.ticks}>
                      <span className="text-base leading-snug text-charcoal/85">{item.text}</span>
                    </Tick>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- log ---------- */}
      <section id="journal" className="scroll-mt-20 pt-16 print:break-before-page print:pt-0">
        <h2 className={h2}>{c.logTitle}</h2>
        <p className="mt-2 text-charcoal/75">{c.logIntro}</p>

        <form onSubmit={addEntry} className="mt-6 rounded-2xl bg-brand-blue-light/60 p-5 print:hidden">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="kit-log-kind" className="text-sm font-semibold text-charcoal">
                {c.kindLabel}
              </label>
              <select
                id="kit-log-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as KitLogKind)}
                className={inputClass}
              >
                {(Object.keys(c.kinds) as KitLogKind[]).map((k) => (
                  <option key={k} value={k}>
                    {c.kinds[k]}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor="kit-log-when" className="text-sm font-semibold text-charcoal">
                {c.whenLabel}
              </label>
              <input
                id="kit-log-when"
                type="datetime-local"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
                onFocus={() => {
                  if (!when) setWhen(nowLocal());
                }}
                className={inputClass}
              />
            </div>
            <div className={kind === "expense" ? "" : "sm:col-span-2"}>
              <label htmlFor="kit-log-note" className="text-sm font-semibold text-charcoal">
                {c.noteLabel}
              </label>
              <input
                id="kit-log-note"
                type="text"
                autoComplete="off"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className={inputClass}
              />
            </div>
            {kind === "expense" && (
              <div>
                <label htmlFor="kit-log-amount" className="text-sm font-semibold text-charcoal">
                  {c.amountLabel}
                </label>
                <input
                  id="kit-log-amount"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className={inputClass}
                />
              </div>
            )}
          </div>
          <button type="submit" disabled={!note.trim()} className={`${primary} mt-5 disabled:cursor-not-allowed disabled:opacity-50`}>
            {c.add}
          </button>
        </form>

        {kit.log.length === 0 ? (
          <p className="mt-6 text-charcoal/70 print:hidden">{c.empty}</p>
        ) : (
          <ul className="mt-6 divide-y divide-black/10 border-y border-black/10">
            {kit.log.map((entry) => (
              <li key={entry.id} className="flex items-start justify-between gap-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-brand-blue">
                    {formatWhen(entry.at, locale)} · {c.kinds[entry.kind] ?? c.kinds.other}
                  </p>
                  <p className="mt-0.5 text-base break-words text-charcoal/85">
                    {entry.note}
                    {entry.amount ? <strong> · {money(parseAmount(entry.amount))}</strong> : null}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`${c.remove} (${entry.note})`}
                  onClick={() => updateKit((k) => ({ ...k, log: k.log.filter((e) => e.id !== entry.id) }))}
                  className="-mr-2 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-xl leading-none text-charcoal/55 hover:bg-black/5 hover:text-charcoal print:hidden"
                >
                  <span aria-hidden>×</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {total > 0 && (
          <p className="mt-4 text-right font-bold text-charcoal">
            {c.total} {money(total)}
          </p>
        )}
        {/* Room to write by hand. */}
        <div aria-hidden className="hidden print:block">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="h-9 border-b border-black/30" />
          ))}
        </div>
      </section>

      <section className="mt-16 rounded-2xl bg-charcoal-dark p-6 sm:p-8 print:hidden">
        <h2 className="font-heading text-2xl font-bold text-white">{c.helpTitle}</h2>
        <p className="mt-2 leading-relaxed text-white/80">{c.help}</p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <a href={`tel:${SITE_PHONE_TEL}`} className={primary}>
            {c.callBtn} · <span className="whitespace-nowrap">{SITE_PHONE}</span>
          </a>
          <a
            href={`mailto:${SITE_EMAIL}`}
            className="rounded-full border-2 border-white/40 px-6 py-2.5 text-center font-heading text-sm font-bold text-white hover:border-white"
          >
            {c.writeBtn}
          </a>
        </div>
      </section>

      <p className="mt-10 text-sm leading-relaxed text-charcoal/70">{c.legal}</p>
      <p className="mt-6 text-sm font-semibold text-charcoal/75">{c.sources}</p>
      <ul className="mt-2 space-y-1 text-sm">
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

      <div className="mt-10 border-t border-black/10 pt-6 print:hidden">
        {confirmClear ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-semibold text-charcoal">{c.clearConfirm}</p>
            <button
              type="button"
              onClick={() => {
                clearKit();
                setConfirmClear(false);
              }}
              className="cursor-pointer rounded-full bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-800"
            >
              {c.clearYes}
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="cursor-pointer rounded-full px-4 py-2 text-sm font-bold text-charcoal hover:bg-black/5"
            >
              {c.clearNo}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="cursor-pointer text-sm font-semibold text-charcoal/70 underline underline-offset-4 hover:text-charcoal"
          >
            {c.clear}
          </button>
        )}
      </div>
    </div>
  );
}
