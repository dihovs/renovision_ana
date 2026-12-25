import type { Locale } from "@/i18n/translations";

/**
 * The free condo water damage kit: every word of it, and the letters it fills.
 *
 * Lead magnet for the search our most-read article answers
 * (/blog/condo-water-damage-who-pays). The landing page is public and indexed;
 * the kit itself sits one level below, noindexed, and is opened from the page
 * after leaving an email, or from the link in that email.
 *
 * What the kit is NOT: it never says who pays or what a policy covers. The
 * owner turned down a coverage checker for that reason (Dec 2026). It helps
 * people act, document and notify. Keep it that way when editing.
 *
 * Sources, read 24 Dec 2026. Check them again before changing a claim:
 * - Electricity: Hydro-Québec, "What to do in case of water damage or flooding".
 * - Telling the syndicate, its duties, the standard unit description: AMF,
 *   "Insuring your condo unit and building".
 * - Telling your insurer: art. 2470 C.C.Q.; ChAD, "Quoi faire, étape par étape"
 *   and "L'obligation de l'assuré de limiter les dommages".
 * - Photos before discarding, samples, receipts, assignment of claim: ChAD.
 * - 24 to 48 hours, sewage: US EPA, "A Brief Guide to Mold, Moisture and Your Home".
 */

export const KIT_PATH = "/trousse-degat-eau";
export const KIT_OPEN_PATH = `${KIT_PATH}/kit`;

/** Quebec's Hydro line for a power cut-off you can't make safely yourself. */
export const HYDRO_PHONE = "1 800 790-2424";
export const HYDRO_PHONE_TEL = "+18007902424";

export type KitSource = { label: string; href: string };

export const kitSources: Record<Locale, KitSource[]> = {
  fr: [
    { label: "Hydro-Québec : dégât d'eau et inondation", href: "https://hydroquebec.com/securite/situations-urgence/degat-eau-inondation.html" },
    { label: "AMF : assurer votre condo et l'immeuble", href: "https://lautorite.qc.ca/grand-public/assurance/assurance-habitation/assurer-son-condo-et-son-immeuble-en-copropriete" },
    { label: "ChAD : quoi faire, étape par étape", href: "https://chad.ca/protection-du-public/sinistres-et-reclamations/quoi-faire-etape-par-etape/" },
    { label: "Code civil du Québec, article 2470", href: "https://www.legisquebec.gouv.qc.ca/fr/version/lc/ccq-1991?code=se%3A2470&historique=20250121" },
    { label: "EPA : moisissure et humidité (en anglais)", href: "https://www.epa.gov/mold/brief-guide-mold-moisture-and-your-home" },
  ],
  en: [
    { label: "Hydro-Québec: water damage and flooding", href: "https://hydroquebec.com/safety/emergencies/water-damage-flooding.html" },
    { label: "AMF: insuring your condo unit and building", href: "https://lautorite.qc.ca/en/general-public/insurance/home-insurance/insuring-your-condo-unit-and-building" },
    { label: "ChAD: your obligation to limit the damage", href: "https://chad.ca/en/protecting-the-public/making-a-claim/lobligation-de-lassure-de-limiter-les-dommages/" },
    { label: "Civil Code of Québec, article 2470 (French)", href: "https://www.legisquebec.gouv.qc.ca/fr/version/lc/ccq-1991?code=se%3A2470&historique=20250121" },
    { label: "EPA: mold, moisture and your home", href: "https://www.epa.gov/mold/brief-guide-mold-moisture-and-your-home" },
  ],
};

/* ---------- the first 24 hours ---------- */

export type KitStep = { id: string; title: string; desc: string };
export type KitPhase = { id: string; when: string; steps: KitStep[] };

/** The first two phases also appear in full on the public page: someone with
 *  water on the floor should not have to hand over an email to read them. */
export const kitPhases: Record<Locale, KitPhase[]> = {
  fr: [
    {
      id: "now",
      when: "Tout de suite",
      steps: [
        {
          id: "safe",
          title: "Restez loin de l'eau et du courant",
          desc: `N'entrez pas dans une pièce mouillée où des prises, des appareils ou le panneau électrique sont touchés. Coupez le disjoncteur principal seulement si le plancher autour du panneau est complètement sec, et vos mains, vos pieds et vos souliers aussi. Sinon, ne touchez à rien et appelez Hydro-Québec au ${HYDRO_PHONE}, qui peut couper le courant à distance. Ne rétablissez pas le courant vous-même : faites d'abord vérifier l'installation par un maître électricien. Si vous ne pouvez pas sortir sans toucher l'eau, appelez le 911.`,
        },
        {
          id: "stop",
          title: "Arrêtez l'eau",
          desc: "Fermez le robinet d'arrêt sous l'évier ou la toilette, ou la valve de votre unité. Si l'eau vient d'ailleurs, appelez le gestionnaire, le concierge ou un membre du conseil, et cognez chez le voisin du dessus.",
        },
      ],
    },
    {
      id: "hour",
      when: "Dans la première heure",
      steps: [
        {
          id: "photos",
          title: "Prenez vos photos avant de déplacer quoi que ce soit",
          desc: "Photos et vidéo de chaque pièce, de l'eau, des plafonds, des murs et des planchers. L'état du début ne se reconstitue pas plus tard.",
        },
        {
          id: "limit",
          title: "Limitez les dégâts",
          desc: "Épongez, aérez, mettez vos biens au sec. Ce sont des gestes simples que votre assureur s'attend à vous voir faire. Attendez de lui parler avant toute réparation permanente. Si l'eau vient d'un égout, n'y touchez pas : c'est un travail pour des professionnels.",
        },
      ],
    },
    {
      id: "today",
      when: "Le jour même",
      steps: [
        {
          id: "syndicate",
          title: "Avisez le syndicat, même si seule votre unité est touchée",
          desc: "Appelez, puis envoyez la lettre 1. C'est le syndicat qui avise l'assureur de l'immeuble et qui voit à la réparation des dommages. Un avis écrit laisse une trace avec une date.",
        },
        {
          id: "insurer",
          title: "Avisez votre assureur, même si vous n'êtes pas certain de réclamer",
          desc: "Le Code civil demande de déclarer un sinistre dès que vous en avez connaissance. Appelez votre assureur ou votre courtier, puis envoyez la lettre 2. Notez la date, le nom de la personne et le numéro de dossier.",
        },
        {
          id: "landlord",
          title: "Vous êtes locataire? Avisez aussi votre propriétaire",
          desc: "C'est votre propriétaire qui parle au syndicat. Votre propre assureur doit quand même être avisé pour vos biens.",
        },
        {
          id: "drying",
          title: "Demandez qui assèche, et quand",
          desc: "Selon l'EPA, sécher dans les 24 à 48 heures évite la moisissure dans la plupart des cas. Posez la question au syndicat et à votre assureur le jour même, et notez la réponse.",
        },
      ],
    },
    {
      id: "day",
      when: "Avant la fin des 24 heures",
      steps: [
        {
          id: "log",
          title: "Commencez votre journal",
          desc: "Chaque appel, chaque visite, chaque dépense, avec la date et un nom. Gardez tous vos reçus, y compris l'hôtel et les repas si vous devez sortir de chez vous.",
        },
        {
          id: "discard",
          title: "Ne jetez rien sans photo ni description",
          desc: "Si un objet doit partir, photographiez-le et décrivez-le d'abord. Gardez un échantillon des matériaux enlevés, comme un morceau de plancher, et la pièce qui a cédé si vous l'avez.",
        },
        {
          id: "sign",
          title: "Lisez avant de signer",
          desc: "Demandez ce qui sera fait et à quel prix avant d'autoriser des travaux. Selon la Chambre de l'assurance de dommages, vous n'êtes jamais obligé de signer une cession de créance, le papier qui permet à un entrepreneur d'être payé directement par votre assureur.",
        },
      ],
    },
  ],
  en: [
    {
      id: "now",
      when: "Right now",
      steps: [
        {
          id: "safe",
          title: "Stay clear of water and power",
          desc: `Stay out of a wet room if outlets, appliances or the electrical panel are affected. Switch off the main breaker only if the floor around the panel is completely dry, and so are your hands, feet and shoes. If not, touch nothing and call Hydro-Québec at ${HYDRO_PHONE}. They can cut the power remotely. Don't turn it back on yourself: have a master electrician check the installation first. If you can't get out without touching the water, call 911.`,
        },
        {
          id: "stop",
          title: "Stop the water",
          desc: "Close the shut-off under the sink or toilet, or the main valve of your unit. If the water comes from somewhere else, call the manager, the concierge or a board member, and knock on the door upstairs.",
        },
      ],
    },
    {
      id: "hour",
      when: "In the first hour",
      steps: [
        {
          id: "photos",
          title: "Take your photos before you move anything",
          desc: "Photos and video of every room, the water, the ceilings, the walls and the floors. You can't recreate how it looked at the start.",
        },
        {
          id: "limit",
          title: "Limit the damage",
          desc: "Mop up, air the place out, get your things off the wet floor. These are simple steps your insurer expects from you. Talk to them before any permanent repair. If the water comes from a sewer, don't touch it: that is work for professionals.",
        },
      ],
    },
    {
      id: "today",
      when: "The same day",
      steps: [
        {
          id: "syndicate",
          title: "Tell the syndicate, even if only your unit is wet",
          desc: "Call, then send letter 1. The syndicate is the one that tells the building's insurer and sees that the damage is repaired. A written notice leaves a dated record.",
        },
        {
          id: "insurer",
          title: "Tell your own insurer, even if you're not sure you'll claim",
          desc: "The Civil Code asks you to declare a loss as soon as you know about it. Call your insurer or broker, then send letter 2. Write down the date, the person's name and the claim number.",
        },
        {
          id: "landlord",
          title: "Renting? Tell your landlord too",
          desc: "Your landlord is the one who deals with the syndicate. Your own insurer still needs to hear about your belongings.",
        },
        {
          id: "drying",
          title: "Ask who is drying it, and when",
          desc: "The EPA says that drying within 24 to 48 hours prevents mould in most cases. Ask the syndicate and your insurer the same day, and write down the answer.",
        },
      ],
    },
    {
      id: "day",
      when: "Before the first 24 hours are up",
      steps: [
        {
          id: "log",
          title: "Start your log",
          desc: "Every call, every visit, every expense, with a date and a name. Keep all your receipts, including hotel and meals if you have to leave home.",
        },
        {
          id: "discard",
          title: "Throw nothing out without a photo and a description",
          desc: "If something has to go, photograph and describe it first. Keep a sample of any material that is removed, like a piece of the floor, and the part that failed if you have it.",
        },
        {
          id: "sign",
          title: "Read before you sign",
          desc: "Ask what will be done and what it costs before you authorize any work. According to Quebec's damage insurance regulator, the ChAD, you never have to sign an assignment of claim, the paper that lets a contractor be paid directly by your insurer.",
        },
      ],
    },
  ],
};

/* ---------- the photo list ---------- */

export type KitCheck = { id: string; text: string };
export type KitPhotoGroup = { title: string; items: KitCheck[] };

export const kitPhotos: Record<Locale, KitPhotoGroup[]> = {
  fr: [
    {
      title: "La pièce au complet",
      items: [
        { id: "p-wide", text: "Chaque pièce touchée, prise de la porte, puis du coin opposé" },
        { id: "p-video", text: "Une vidéo lente de tout le logement, en disant la date et l'heure à voix haute" },
        { id: "p-intact", text: "Les pièces voisines qui ont l'air intactes" },
      ],
    },
    {
      title: "L'eau et les surfaces",
      items: [
        { id: "p-source", text: "L'endroit d'où l'eau semble venir, si vous pouvez l'approcher sans danger" },
        { id: "p-ceiling", text: "Plafonds et murs : taches, gouttes, bulles de peinture, avec un ruban à mesurer dans l'image" },
        { id: "p-floor", text: "Planchers et plinthes : joints gonflés, lattes soulevées, eau dessous" },
        { id: "p-hidden", text: "L'intérieur des garde-robes et des armoires, surtout sous l'évier" },
      ],
    },
    {
      title: "Vos biens",
      items: [
        { id: "p-items", text: "Chaque objet abîmé, seul dans l'image" },
        { id: "p-labels", text: "Marques, modèles et numéros de série" },
        { id: "p-before", text: "Tout ce que vous devez jeter, avant de le jeter" },
      ],
    },
    {
      title: "L'immeuble et la suite",
      items: [
        { id: "p-common", text: "Le corridor, l'escalier ou le garage, s'il y a de l'eau là aussi" },
        { id: "p-daily", text: "Les mêmes angles une fois par jour jusqu'à la fin du séchage" },
      ],
    },
  ],
  en: [
    {
      title: "The whole room",
      items: [
        { id: "p-wide", text: "Every affected room from the doorway, then from the opposite corner" },
        { id: "p-video", text: "One slow video of the whole unit, saying the date and time out loud" },
        { id: "p-intact", text: "The rooms next to it that look fine" },
      ],
    },
    {
      title: "The water and the surfaces",
      items: [
        { id: "p-source", text: "Where the water seems to come from, if you can get near it safely" },
        { id: "p-ceiling", text: "Ceilings and walls: stains, drips, bubbling paint, with a tape measure in the picture" },
        { id: "p-floor", text: "Floors and baseboards: swollen joints, lifted boards, water underneath" },
        { id: "p-hidden", text: "Inside closets and cabinets, especially under the sink" },
      ],
    },
    {
      title: "Your belongings",
      items: [
        { id: "p-items", text: "Each damaged item on its own" },
        { id: "p-labels", text: "Brands, models and serial numbers" },
        { id: "p-before", text: "Anything you have to throw out, before you throw it out" },
      ],
    },
    {
      title: "The building, and the days after",
      items: [
        { id: "p-common", text: "The hallway, stairs or garage, if there is water there too" },
        { id: "p-daily", text: "The same angles once a day until the drying is done" },
      ],
    },
  ],
};

/* ---------- the letters ---------- */

export const KIT_FIELDS = [
  "name",
  "unit",
  "address",
  "phone",
  "email",
  "date",
  "time",
  "rooms",
  "source",
  "syndicate",
  "insurer",
  "policy",
] as const;
export type KitField = (typeof KIT_FIELDS)[number];
export type KitFields = Partial<Record<KitField, string>>;

/** What stands in a letter where a field is still empty. Bracketed so nobody
 *  sends one without noticing. */
export const kitBlanks: Record<Locale, Record<KitField, string>> = {
  fr: {
    name: "[votre nom]",
    unit: "[numéro d'unité]",
    address: "[adresse de l'immeuble]",
    phone: "[votre téléphone]",
    email: "[votre courriel]",
    date: "[date]",
    time: "[heure]",
    rooms: "[pièces touchées]",
    source: "[d'où l'eau semble venir, ou « inconnue pour l'instant »]",
    syndicate: "[syndicat ou gestionnaire]",
    insurer: "[votre assureur]",
    policy: "[numéro de police]",
  },
  en: {
    name: "[your name]",
    unit: "[unit number]",
    address: "[building address]",
    phone: "[your phone]",
    email: "[your email]",
    date: "[date]",
    time: "[time]",
    rooms: "[rooms affected]",
    source: "[where the water seems to come from, or “not known yet”]",
    syndicate: "[syndicate or manager]",
    insurer: "[your insurer]",
    policy: "[policy number]",
  },
};

/** "2026-12-24" to "24 décembre 2026". Built from its parts: `new Date(iso)`
 *  is UTC midnight, which is the day before in Quebec. */
export function formatKitDate(iso: string, locale: Locale): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const [, y, m, d] = match.map(Number);
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-CA" : "en-CA", {
    dateStyle: "long",
  }).format(new Date(y, m - 1, d));
}

/** "21:15" to "21 h 15" or "9:15 PM". */
export function formatKitTime(value: string, locale: Locale): string {
  const match = /^(\d{2}):(\d{2})/.exec(value);
  if (!match) return value;
  const hour = Number(match[1]);
  if (locale === "fr") return `${hour} h${match[2] === "00" ? "" : ` ${match[2]}`}`;
  return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? "AM" : "PM"}`;
}

export type KitLetterId = "syndicate" | "insurer" | "neighbour" | "followup";
export const KIT_LETTERS: KitLetterId[] = ["syndicate", "insurer", "neighbour", "followup"];

export type KitLetter = { subject: string; body: string };

/**
 * One letter, filled with whatever has been typed so far.
 *
 * Facts and questions only. No letter says who is at fault, who pays, or that
 * something is covered, and none states something the reader may not have done.
 */
export function buildKitLetter(id: KitLetterId, fields: KitFields, locale: Locale): KitLetter {
  const v = (key: KitField): string => {
    const value = fields[key]?.trim();
    if (!value) return kitBlanks[locale][key];
    if (key === "date") return formatKitDate(value, locale);
    return key === "time" ? formatKitTime(value, locale) : value;
  };
  const place = locale === "fr" ? `unité ${v("unit")}, ${v("address")}` : `unit ${v("unit")}, ${v("address")}`;

  if (locale === "fr") {
    switch (id) {
      case "syndicate":
        return {
          subject: `Avis de dégât d'eau, ${place}`,
          body: `À : ${v("syndicate")}

Bonjour,

Je vous avise d'un dégât d'eau qui touche mon unité.

Endroit : ${place}
Constaté le : ${v("date")}, ${v("time")}
Pièces touchées : ${v("rooms")}
Provenance apparente de l'eau : ${v("source")}

Je peux vous envoyer des photos datées.

Pouvez-vous :
1. me confirmer par écrit que vous avez reçu cet avis;
2. me dire si l'assureur du syndicat a été avisé, et me donner le numéro de dossier et le nom de l'expert en sinistre;
3. me dire qui s'occupe de l'assèchement et quand l'équipe passera;
4. faire vérifier les parties communes et les unités voisines;
5. m'envoyer la description de l'unité de référence qui se trouve au registre de la copropriété.

Cet avis décrit ce que j'ai constaté. Il ne se prononce pas sur la responsabilité de qui que ce soit.

Vous pouvez me joindre au ${v("phone")} ou à ${v("email")}.

Merci,
${v("name")}`,
        };
      case "insurer":
        return {
          subject: `Déclaration de sinistre, dégât d'eau, police ${v("policy")}`,
          body: `À : ${v("insurer")}
Numéro de police : ${v("policy")}

Bonjour,

Je vous déclare un dégât d'eau dans mon condo.

Endroit : ${place}
Constaté le : ${v("date")}, ${v("time")}
Pièces touchées : ${v("rooms")}
Provenance apparente de l'eau : ${v("source")}
Syndicat ou gestionnaire : ${v("syndicate")}

Je peux vous envoyer des photos datées et une liste des biens touchés.

Pouvez-vous me répondre par écrit sur ces points :
1. le numéro de dossier et le nom de l'expert en sinistre;
2. les mesures d'urgence que je peux autoriser dès maintenant, dont l'assèchement;
3. ce que je dois garder ou photographier avant de jeter quoi que ce soit;
4. les dépenses à noter et les reçus à garder si je dois me loger ailleurs;
5. les documents dont vous avez besoin, et pour quand.

J'attends vos consignes avant toute réparation permanente.

Vous pouvez me joindre au ${v("phone")} ou à ${v("email")}.

Merci,
${v("name")}`,
        };
      case "neighbour":
        return {
          subject: `Dégât d'eau dans l'immeuble`,
          body: `Bonjour, c'est ${v("name")}, de l'unité ${v("unit")}. J'ai de l'eau chez moi depuis le ${v("date")}, ${v("time")} (${v("rooms")}). Pouvez-vous vérifier vos robinets, votre toilette, votre laveuse, votre lave-vaisselle et votre chauffe-eau, et fermer l'eau si quelque chose coule? J'avise aussi le syndicat. Mon numéro : ${v("phone")}. Merci!`,
        };
      case "followup":
        return {
          subject: `Suivi : dégât d'eau, ${place}`,
          body: `À : ${v("syndicate")}

Bonjour,

Je fais un suivi de mon avis de dégât d'eau constaté le ${v("date")} (${place}).

Je n'ai pas encore de réponse sur ces points :
- le numéro de dossier de l'assureur du syndicat et le nom de l'expert en sinistre;
- la date de l'assèchement et le nom de l'entreprise;
- la vérification des parties communes et des unités voisines.

Des matériaux peuvent encore être humides. Pouvez-vous me répondre par écrit aujourd'hui, même si c'est pour me dire quand j'aurai la réponse?

Vous pouvez me joindre au ${v("phone")} ou à ${v("email")}.

Merci,
${v("name")}`,
        };
    }
  }

  switch (id) {
    case "syndicate":
      return {
        subject: `Notice of water damage, ${place}`,
        body: `To: ${v("syndicate")}

Hello,

I am writing to notify you of water damage affecting my unit.

Location: ${place}
Noticed on: ${v("date")}, ${v("time")}
Rooms affected: ${v("rooms")}
Where the water seems to come from: ${v("source")}

I can send you dated photos.

Could you please:
1. confirm in writing that you received this notice;
2. tell me whether the syndicate's insurer has been notified, and give me the claim number and the claims adjuster's name;
3. tell me who is handling the drying and when the crew is coming;
4. have the common areas and neighbouring units checked;
5. send me the description of the standard unit kept in the co-ownership register.

This notice describes what I observed. It takes no position on anyone's responsibility.

You can reach me at ${v("phone")} or ${v("email")}.

Thank you,
${v("name")}`,
      };
    case "insurer":
      return {
        subject: `Notice of loss, water damage, policy ${v("policy")}`,
        body: `To: ${v("insurer")}
Policy number: ${v("policy")}

Hello,

I am reporting water damage in my condo.

Location: ${place}
Noticed on: ${v("date")}, ${v("time")}
Rooms affected: ${v("rooms")}
Where the water seems to come from: ${v("source")}
Syndicate or manager: ${v("syndicate")}

I can send you dated photos and a list of the belongings affected.

Could you please answer these points in writing:
1. the claim number and the claims adjuster's name;
2. which emergency measures I can authorize right away, including drying;
3. what I need to keep or photograph before throwing anything out;
4. which expenses to track and which receipts to keep if I have to stay elsewhere;
5. which documents you need, and by when.

I am waiting for your instructions before any permanent repair.

You can reach me at ${v("phone")} or ${v("email")}.

Thank you,
${v("name")}`,
      };
    case "neighbour":
      return {
        subject: `Water damage in the building`,
        body: `Hi, this is ${v("name")} from unit ${v("unit")}. I've had water coming into my place since ${v("date")}, ${v("time")} (${v("rooms")}). Could you check your taps, toilet, washer, dishwasher and water heater, and shut the water off if anything is leaking? I'm letting the syndicate know too. My number is ${v("phone")}. Thank you!`,
      };
    case "followup":
      return {
        subject: `Follow-up: water damage, ${place}`,
        body: `To: ${v("syndicate")}

Hello,

I am following up on my notice of water damage noticed on ${v("date")} (${place}).

I don't have an answer yet on these points:
- the claim number with the syndicate's insurer and the claims adjuster's name;
- the drying date and the name of the company;
- the check of the common areas and neighbouring units.

Some materials may still be wet. Could you please answer in writing today, even if it is only to tell me when I'll have the answer?

You can reach me at ${v("phone")} or ${v("email")}.

Thank you,
${v("name")}`,
      };
  }
}

/* ---------- the public page's questions ---------- */

export const kitFaq: Record<Locale, { question: string; answer: string }[]> = {
  fr: [
    {
      question: "Dois-je aviser le syndicat si seule mon unité est touchée?",
      answer:
        "Oui. L'Autorité des marchés financiers demande au copropriétaire d'aviser le syndicat dès qu'un sinistre touche son unité ou une partie de l'immeuble. Le syndicat avise ensuite son propre assureur et voit à la réparation des dommages.",
    },
    {
      question: "Dois-je aviser mon assureur si je ne veux pas réclamer?",
      answer:
        "Oui, avisez-le. Selon la Chambre de l'assurance de dommages, il faut déclarer tout sinistre qui pourrait mener à une réclamation dès que vous en avez connaissance, même si vous ne réclamez pas ensuite. Un avis tardif peut vous coûter une indemnité.",
    },
    {
      question: "Combien de temps ai-je pour assécher?",
      answer:
        "Visez 24 à 48 heures. Selon l'EPA, des matériaux séchés dans ce délai ne développent pas de moisissure dans la plupart des cas.",
    },
    {
      question: "La trousse dit-elle qui va payer?",
      answer:
        "Non. Cela dépend de votre déclaration de copropriété, des polices d'assurance et des faits. La trousse vous aide à agir, à documenter et à aviser les bonnes personnes. Pour une question de droit ou de couverture, parlez à votre assureur, à un avocat ou à un notaire.",
    },
    {
      question: "Que faites-vous de ce que j'écris dans les lettres?",
      answer:
        "Rien. Les lettres se remplissent dans votre navigateur et ce que vous y écrivez reste sur votre appareil. Nous recevons seulement ce que vous entrez dans le formulaire de cette page.",
    },
    {
      question: "Allez-vous m'appeler?",
      answer:
        "Seulement si vous cochez la case qui le demande. Dans ce cas, nous vous appelons en semaine, entre 9 h et 17 h.",
    },
  ],
  en: [
    {
      question: "Do I have to tell the syndicate if only my unit is wet?",
      answer:
        "Yes. Quebec's financial regulator, the AMF, asks co-owners to inform the syndicate when a loss affects their unit or part of the building. The syndicate then tells its own insurer and sees that the damage is repaired.",
    },
    {
      question: "Do I have to tell my insurer if I don't want to claim?",
      answer:
        "Yes, tell them. According to the Chambre de l'assurance de dommages, any loss that could lead to a claim has to be declared as soon as you know about it, even if you don't claim afterwards. Telling them late can cost you compensation.",
    },
    {
      question: "How long do I have to dry it out?",
      answer:
        "Aim for 24 to 48 hours. The EPA says that materials dried within that time don't grow mould in most cases.",
    },
    {
      question: "Does the kit tell me who pays?",
      answer:
        "No. That depends on your declaration of co-ownership, the insurance policies and the facts. The kit helps you act, document and notify the right people. For a question about the law or your coverage, talk to your insurer, a lawyer or a notary.",
    },
    {
      question: "What do you do with what I type in the letters?",
      answer:
        "Nothing. The letters are filled in your browser, and what you type stays on your device. We only receive what you enter in the form on this page.",
    },
    {
      question: "Will you call me?",
      answer:
        "Only if you tick the box asking us to. If you do, we call on weekdays between 9 AM and 5 PM.",
    },
  ],
};
