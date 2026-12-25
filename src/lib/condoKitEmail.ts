import type { Locale } from "@/i18n/translations";
import { HYDRO_PHONE } from "./condoKit";
import {
  SITE_ADDRESS,
  SITE_EMAIL,
  SITE_NAME,
  SITE_PHONE,
  SITE_PHONE_TEL,
  SITE_URL,
} from "./constants";

/** The two emails the condo kit form sends: the kit to the person who asked
 *  for it, and a short notice to the owner. See /api/kit. */

export type KitTiming = "now" | "recent" | "preparing";

export type KitRequest = {
  email: string;
  locale: Locale;
  timing?: KitTiming;
  /** Only when they ticked "please call me". */
  phone?: string;
  marketingConsent: boolean;
  consentWording?: string;
};

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const COPY = {
  fr: {
    subject: "Votre trousse dégât d'eau en condo",
    greeting: "Bonjour,",
    intro:
      "Voici la trousse que vous avez demandée. Gardez ce courriel : le lien fonctionne sur votre téléphone et votre ordinateur.",
    button: "Ouvrir ma trousse",
    firstTitle: "Si l'eau coule en ce moment",
    first: [
      `N'entrez pas dans une pièce mouillée où le courant est touché. Hydro-Québec peut couper le courant à distance : ${HYDRO_PHONE}.`,
      "Fermez l'eau, ou appelez le gestionnaire si elle vient d'ailleurs.",
      "Prenez des photos avant de déplacer quoi que ce soit.",
      "Avisez le syndicat et votre assureur le jour même. Les lettres sont prêtes dans la trousse.",
    ],
    insideTitle: "Dans la trousse",
    inside: [
      "Quoi faire dans les 24 premières heures, à cocher",
      "La liste des photos à prendre",
      "Un journal pour vos appels, vos visites et vos dépenses",
      "Quatre lettres et messages à remplir : syndicat, assureur, voisin et suivi",
    ],
    call: `Besoin de quelqu'un pour assécher ou réparer? Répondez à ce courriel ou appelez-nous au <a href="tel:${SITE_PHONE_TEL}" style="color:#2b5c9e;">${SITE_PHONE}</a>, en semaine de 9 h à 17 h.`,
    callback: "Vous avez demandé un appel : nous vous appelons en semaine, entre 9 h et 17 h.",
    signoff: "Cordialement,",
    title: "Président, Renovision AnA",
    why: "Vous recevez ce courriel parce que cette adresse a été entrée sur renovisionana.ca pour recevoir la trousse.",
    once: "C'est le seul courriel que nous envoyons pour cette demande.",
    optedIn: `Vous avez aussi accepté de recevoir nos conseils et nos offres à l'occasion. Pour les arrêter, écrivez « arrêt » à ${SITE_EMAIL}.`,
    legal:
      "La trousse aide à agir et à documenter. Elle ne dit pas qui paie ni ce que votre police couvre, et ce n'est pas un avis juridique.",
  },
  en: {
    subject: "Your condo water damage kit",
    greeting: "Hi,",
    intro:
      "Here is the kit you asked for. Keep this email: the link works on your phone and your computer.",
    button: "Open my kit",
    firstTitle: "If water is running right now",
    first: [
      `Stay out of a wet room where power is affected. Hydro-Québec can cut the power remotely: ${HYDRO_PHONE}.`,
      "Shut the water off, or call the manager if it comes from somewhere else.",
      "Take photos before you move anything.",
      "Tell the syndicate and your insurer the same day. The letters are ready in the kit.",
    ],
    insideTitle: "In the kit",
    inside: [
      "What to do in the first 24 hours, with boxes to tick",
      "The list of photos to take",
      "A log for your calls, visits and expenses",
      "Four letters and messages to fill in: syndicate, insurer, neighbour and follow-up",
    ],
    call: `Need someone to dry or repair it? Reply to this email or call us at <a href="tel:${SITE_PHONE_TEL}" style="color:#2b5c9e;">${SITE_PHONE}</a>, weekdays 9 AM to 5 PM.`,
    callback: "You asked for a call: we'll call you on a weekday, between 9 AM and 5 PM.",
    signoff: "Warm regards,",
    title: "President, Renovision AnA",
    why: "You're receiving this because this address was entered on renovisionana.ca to get the kit.",
    once: "This is the only email we send for this request.",
    optedIn: `You also agreed to get our tips and offers from time to time. To stop them, write “stop” to ${SITE_EMAIL}.`,
    legal:
      "The kit helps you act and keep records. It doesn't say who pays or what your policy covers, and it is not legal advice.",
  },
} as const;

export function renderKitEmail(
  request: KitRequest,
  kitUrl: string,
): { subject: string; html: string; text: string } {
  const t = COPY[request.locale];
  const list = (items: readonly string[]) =>
    `<ul style="margin:8px 0 0;padding-left:20px;">${items.map((i) => `<li style="margin:5px 0;">${i}</li>`).join("")}</ul>`;
  const address = `${SITE_ADDRESS.streetAddress}, ${SITE_ADDRESS.addressLocality} (${SITE_ADDRESS.addressRegion}) ${SITE_ADDRESS.postalCode}`;
  const footnote = [t.why, request.marketingConsent ? t.optedIn : t.once].join(" ");

  const html = `
  <div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#2b2b2b;max-width:560px;">
    <div style="padding-bottom:14px;border-bottom:2px solid #eaf1fb;">
      <img src="${SITE_URL}/renovision-logo.png" alt="${esc(SITE_NAME)}" width="48" height="55" style="height:55px;width:auto;" />
    </div>
    <p style="margin:20px 0 12px;">${t.greeting}</p>
    <p style="margin:0 0 20px;">${t.intro}</p>
    <p style="margin:0 0 24px;">
      <a href="${esc(kitUrl)}" style="display:inline-block;background:#3d7d24;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 28px;border-radius:999px;">${t.button}</a>
    </p>
    ${request.phone ? `<p style="margin:0 0 20px;"><strong>${t.callback}</strong></p>` : ""}
    <div style="background:#eaf1fb;border-radius:10px;padding:14px 18px;margin:0 0 20px;">
      <strong style="color:#1f4677;">${t.firstTitle}</strong>
      ${list(t.first)}
    </div>
    <strong style="color:#1f4677;">${t.insideTitle}</strong>
    ${list(t.inside)}
    <p style="margin:20px 0 24px;">${t.call}</p>
    <p style="margin:0;">${t.signoff}</p>
    <p style="margin:2px 0 0;"><strong style="color:#2b5c9e;">Artush</strong><br><span style="color:#666;font-size:13px;">${t.title}</span></p>
    <div style="margin-top:26px;padding-top:14px;border-top:1px solid #e5e5e5;color:#777;font-size:12px;">
      <p style="margin:0 0 8px;">${footnote}</p>
      <p style="margin:0 0 8px;">${t.legal}</p>
      <strong style="color:#2b5c9e;">${esc(SITE_NAME)}</strong><br>
      ${esc(address)}<br>
      <a href="tel:${SITE_PHONE_TEL}" style="color:#2b5c9e;">${SITE_PHONE}</a> ·
      <a href="mailto:${SITE_EMAIL}" style="color:#2b5c9e;">${SITE_EMAIL}</a>
    </div>
  </div>`;

  const plain = (s: string) => s.replace(/<[^>]+>/g, "");
  const text = [
    t.greeting,
    t.intro,
    `${t.button}: ${kitUrl}`,
    ...(request.phone ? [t.callback] : []),
    `${t.firstTitle}\n${t.first.map((i) => `- ${i}`).join("\n")}`,
    `${t.insideTitle}\n${t.inside.map((i) => `- ${i}`).join("\n")}`,
    plain(t.call),
    `${t.signoff}\nArtush\n${t.title}`,
    `${footnote}\n${t.legal}\n${SITE_NAME}, ${address}, ${SITE_PHONE}, ${SITE_EMAIL}`,
  ].join("\n\n");

  return { subject: t.subject, html, text };
}

/* ---------- what the owner reads ---------- */

const TIMING_LABEL: Record<KitTiming, string> = {
  now: "Water damage happening now",
  recent: "Water damage in the past few days",
  preparing: "Getting ready, no water damage yet",
};

/** One line for the Leads page, in the owner's words, not the visitor's. */
export function kitLeadSummary(request: KitRequest): string {
  return [
    "Asked for the free condo water damage kit.",
    request.timing ? `${TIMING_LABEL[request.timing]}.` : "",
    request.phone ? "Wants a call." : "Did not ask for a call.",
  ]
    .filter(Boolean)
    .join(" ");
}

export function renderKitOwnerEmail(request: KitRequest, kitSent: boolean): { subject: string; html: string } {
  const urgent = Boolean(request.phone) && request.timing === "now";
  const row = (label: string, value: string) =>
    `<tr><td style="padding:4px 12px 4px 0;color:#666;vertical-align:top;">${label}</td><td>${value}</td></tr>`;
  const next = request.phone
    ? "They asked for a call."
    : request.marketingConsent
      ? "They agreed to tips and offers by email, but did not ask for a call."
      : "They only asked for the kit. They did not agree to offers, so please don't send any.";
  return {
    subject: `${urgent ? "🚨 URGENT: " : ""}Condo kit: ${request.phone ? "call requested" : "new request"} (${request.email})`,
    html: `
    <div style="font-family:Arial,sans-serif;font-size:14px;color:#2b2b2b;max-width:560px;">
      <h2 style="color:#2b5c9e;margin:0 0 12px;">Someone asked for the condo water damage kit</h2>
      <p style="background:#eaf1fb;border-radius:8px;padding:10px 14px;margin:0 0 14px;"><strong>${next}</strong></p>
      <table cellpadding="0" cellspacing="0" style="font-size:14px;">
        ${row("Situation", request.timing ? TIMING_LABEL[request.timing] : "Not answered")}
        ${row("Phone", request.phone ? `<a href="tel:${esc(request.phone)}">${esc(request.phone)}</a>` : "Not given")}
        ${row("Email", `<a href="mailto:${esc(request.email)}">${esc(request.email)}</a>`)}
        ${row("Language", request.locale === "fr" ? "French" : "English")}
        ${row("Tips and offers", request.marketingConsent ? `Yes${request.consentWording ? `: <em>${esc(request.consentWording)}</em>` : ""}` : "No")}
        ${row("Kit email", kitSent ? "Sent" : "Not sent (they could still open the kit on screen)")}
      </table>
    </div>`,
  };
}
