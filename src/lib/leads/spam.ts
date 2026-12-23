/**
 * Is this website enquiry spam?
 *
 * Written against what actually arrived in December 2026: a run of contact-form
 * submissions whose NAME was a web address, with phone numbers that cannot
 * exist in North America and one mailbox reused under several names.
 *
 * Two rules shape everything here:
 *
 * 1. NOTHING IS THROWN AWAY. A lead that scores as spam is still stored, under
 *    the Spam filter on /admin/leads with the reasons in its notes. It just
 *    does not email or notify the owner, and does not send the sender a
 *    confirmation. Losing one real client costs more than a hundred spams.
 *
 * 2. ONE WEAK SIGN IS NEVER ENOUGH. Real people mistype a phone digit, paste a
 *    link to a listing, or fill the form from autofill in two seconds. Each of
 *    those scores 2 and passes on its own; it takes SPAM_THRESHOLD to be held.
 *    Only signs no customer produces (a web address as a name, the hidden
 *    field filled in) reach the threshold alone.
 *
 * Pure: no database, no request. See spamHistory.ts for the lookup.
 */

export const SPAM_THRESHOLD = 3;

export type SpamSignals = {
  name: string;
  phone: string;
  email: string;
  message?: string;
  /** The hidden field. People never see it, so any value came from a script. */
  trap?: unknown;
  /** Seconds between the form appearing and being sent, when the page says. */
  secondsOnForm?: unknown;
  /** True when the browser said the request came from some other website. */
  foreignOrigin?: boolean;
  /** Same email already used here under a different name, or already held. */
  emailReused?: boolean;
  /** Far more enquiries from this visitor today than any customer sends. */
  tooMany?: boolean;
};

export type SpamVerdict = { spam: boolean; score: number; reasons: string[] };

const URL_LIKE = /(?:https?:\/\/|www\.)\S+/i;
/** A name that is nothing BUT a domain: "examplename.com". Needs a common
 *  ending so "J.Tremblay" and "St.Pierre" stay names. */
const BARE_DOMAIN = /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|info|biz|ru|cn|xyz|top|online|site|shop|io|co|google)(?:\/\S*)?$/i;

const PLACEHOLDER_NAME = /^(?:test|tester|testing|test user|user test|example|example name|asdf+|qwerty|john doe|jane doe)$/i;

/** Sales pitches, not renovation work. Whole phrases only: a customer may well
 *  write "website" or "Google", and must not be held for it. */
const PITCH =
  /\b(?:backlinks?|guest posts?|link building|seo (?:services?|agency|expert|audit)|rank(?:ing)? (?:higher|#?1|first) (?:on|in) google|first page of google|crypto(?:currency)? invest\w*|online casino|web traffic|(?:service|agence) (?:de )?(?:seo|r[ée]f[ée]rencement))\b/i;

/**
 * Can this number exist? North American numbers only: anything that is not ten
 * digits (or eleven starting with 1) is left alone, because a customer with a
 * foreign mobile is ordinary in Montreal.
 *
 * An area code or exchange never starts with 0 or 1, an area code never has 9
 * in the middle, and 555-01xx is reserved for films and examples.
 */
export function isImpossiblePhone(phone: string): boolean {
  const trimmed = phone.trim();
  let digits = trimmed.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  else if (trimmed.startsWith("+")) return false; // a real foreign prefix
  if (digits.length !== 10) return false;
  if (!/^[2-9][0-8]\d[2-9]\d{6}$/.test(digits)) return true;
  return /^\d{3}55501\d\d$/.test(digits);
}

/** Stored when someone left only an email, which the estimator allows. */
export const NO_NAME = { en: "(email only)", fr: "(courriel seulement)" };

/**
 * Could these two names be one person? Yes when either is missing, or when one
 * is the start of the other: "Marie" asking for her breakdown and "Marie
 * Tremblay" booking the visit is a customer coming back, not a reused mailbox.
 */
export function couldBeSamePerson(a: string, b: string): boolean {
  if (Object.values(NO_NAME).some((n) => n === a || n === b)) return true;
  const [short, long] = [a, b]
    .map((s) => `${s.trim().toLowerCase().replace(/\s+/g, " ")} `)
    .sort((x, y) => x.length - y.length);
  return long.startsWith(short);
}

export function looksLikeWebAddress(name: string): boolean {
  const value = name.trim();
  return URL_LIKE.test(value) || BARE_DOMAIN.test(value);
}

export function assessLead(lead: SpamSignals): SpamVerdict {
  const reasons: string[] = [];
  let score = 0;
  const add = (points: number, reason: string) => {
    score += points;
    reasons.push(reason);
  };

  if (looksLikeWebAddress(lead.name)) add(3, "the name is a web address");
  if (typeof lead.trap === "string" && lead.trap.trim()) add(3, "filled in a hidden field");
  if (lead.tooMany) add(3, "too many enquiries from one visitor today");

  if (PLACEHOLDER_NAME.test(lead.name.trim())) add(2, "placeholder name");
  if (isImpossiblePhone(lead.phone)) add(2, "the phone number cannot exist");
  if (lead.emailReused) add(2, "same email already used under another name");
  if (lead.foreignOrigin) add(2, "sent from another website");

  const message = lead.message ?? "";
  if (URL_LIKE.test(message)) add(2, "link in the message");
  if (PITCH.test(message)) add(2, "reads like a sales pitch");

  if (typeof lead.secondsOnForm === "number" && lead.secondsOnForm >= 0 && lead.secondsOnForm < 3) {
    add(2, "sent within 3 seconds");
  }

  return { spam: score >= SPAM_THRESHOLD, score, reasons };
}

/* ---------- how a held lead is stored ---------- */

/**
 * Held leads are marked by a prefix on the free-text `source` column rather
 * than a new column or status, so this works without a database migration and
 * releasing one restores exactly what it was: "spam:contact:organic_google"
 * back to "contact:organic_google". The browser cannot claim this channel —
 * sanitizeLeadSource only admits web, chat and contact.
 */
const SPAM_PREFIX = "spam:";

export function isSpamSource(source: string | null | undefined): boolean {
  return (source ?? "").startsWith(SPAM_PREFIX);
}

export function toSpamSource(source: string | null | undefined): string {
  return isSpamSource(source) ? source! : `${SPAM_PREFIX}${source || "website"}`;
}

export function fromSpamSource(source: string | null | undefined): string {
  return isSpamSource(source) ? source!.slice(SPAM_PREFIX.length) || "website" : source || "website";
}

/** What the owner reads on a held lead. The message is kept here because the
 *  leads table has no column for it and no email went out carrying it. */
export function heldNote(reasons: string[], message?: string): string {
  const why = `Held as possible spam: ${reasons.join("; ")}.`;
  return (message?.trim() ? `${why}\n\nTheir message:\n${message.trim()}` : why).slice(0, 5000);
}
