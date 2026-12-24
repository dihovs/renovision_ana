"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";
import LeadCaptureForm, { type ContactDetails } from "./LeadCaptureForm";
import EmailGateForm from "./EmailGateForm";
import JobPhotos from "./JobPhotos";
import HandymanCalculator, { type TripFeeOutcome } from "./HandymanCalculator";
import { ChatMessage } from "./chatLogic";
import type { RiskAssessment } from "@/lib/estimator/risk";
import { calculateHandymanEstimate, calculateTax, formatCents, formatCentsPrecise } from "@/lib/estimator/calculate";
import { stripImageMetadata } from "@/lib/stripImageMetadata";
import { formatReference } from "@/lib/leads/reference";
import { leadSourceFor } from "@/lib/attribution";
import type { ProjectBrief } from "@/lib/projectBrief";

/**
 * The conversation itself — header, disclaimer, message list, option rows,
 * calculator, lead form, composer. Everything that makes the estimator work
 * lives here; the shells in ChatWidget.tsx only decide where it sits.
 *
 * "floating" is the corner overlay that has always been mounted in the root
 * layout. "inline" is the same conversation dropped into normal page flow on
 * /estimation, where the tool IS the page rather than something you click a
 * bubble to reach. The two differ in chrome and in how the list scrolls —
 * never in behaviour.
 */
export type ChatVariant = "floating" | "inline";

type ChatTrack = "unset" | "handyman" | "renovation";

const UNLOCK_STORAGE_KEY = "renovision-estimator-unlock";

let idCounter = 0;
const nextId = () => `msg-${++idCounter}`;

type EstimateLine = {
  name: string;
  quantity: number;
  unit: string;
  total: string;
  laborHours: number;
};

type EstimateDetails = {
  scopeSummary: string;
  low: string;
  expected: string;
  high: string;
  lines: EstimateLine[];
  subtotal: string;
  gst: string;
  qst: string;
  total: string;
  totalLaborHours: number;
  estimatedWorkDays: number;
  exclusions: string[];
  /** How the job's unknowns moved the range. Absent on handyman estimates. */
  risk?: RiskAssessment;
  riskNote?: string | null;
  /** Our signed copy of this estimate, for the line by line email. Absent on
   *  handyman estimates, whose lines are already on screen. */
  breakdownToken?: string | null;
  /** The past job whose photos go beside this estimate, if one is close enough. */
  jobPhotoId?: string | null;
};

/** Server-side cap; mirrored here so the request is trimmed before it is sent. */
const MAX_PHOTOS_TO_SEND = 4;

/**
 * Total base64 budget for the photo array.
 *
 * The platform rejects request bodies over 4.5 MB. Base64 inflates bytes by a
 * third, and the rest of the payload — brief, line items, notes — needs room
 * too, so this leaves a deliberate margin rather than aiming at the ceiling.
 */
const MAX_PHOTO_PAYLOAD_CHARS = 3_200_000;

/**
 * The photos most worth keeping, newest first.
 *
 * Newest wins because a customer who keeps photographing is narrowing in on
 * the problem: the last shot is usually the close-up of the damage, and the
 * first is the doorway they took on the way in.
 */
function selectPhotosToSend(all: string[]): string[] {
  const kept: string[] = [];
  let budget = MAX_PHOTO_PAYLOAD_CHARS;

  for (const photo of [...all].reverse()) {
    if (kept.length >= MAX_PHOTOS_TO_SEND) break;
    if (photo.length > budget) continue;
    budget -= photo.length;
    kept.push(photo);
  }

  // Back into the order they were taken, which is the order they get described.
  return kept.reverse();
}

type LeadFormData = ContactDetails & {
  address?: string;
  marketingConsent: boolean;
  consent?: { grantedAt: string; wording: string; locale: string; source: string };
};

type UiStep = "chat" | "leadCapture" | "breakdown" | "emailGate" | "done";

type ChatStreamEvent =
  | { type: "text"; text: string }
  | ({ type: "estimate" } & EstimateDetails)
  | { type: "collectContact"; brief?: ProjectBrief | null }
  | { type: "error"; message: string }
  | { type: "rateLimited" }
  | { type: "emailRequired" }
  | { type: "done" };

async function streamChat(
  history: { role: "user" | "assistant"; content: string; imageDataUrl?: string }[],
  locale: "en" | "fr",
  track: "handyman" | "renovation",
  unlockToken: string | null,
  onEvent: (event: ChatStreamEvent) => void,
) {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: history, locale, track, unlockToken: unlockToken ?? undefined }),
  });

  if (res.status === 403) {
    onEvent({ type: "emailRequired" });
    return;
  }

  if (res.status === 429) {
    onEvent({ type: "rateLimited" });
    return;
  }

  if (!res.ok || !res.body) {
    onEvent({ type: "error", message: "Request failed" });
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIndex;
    while ((newlineIndex = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newlineIndex).trim();
      buffer = buffer.slice(newlineIndex + 1);
      if (!line) continue;
      onEvent(JSON.parse(line) as ChatStreamEvent);
    }
  }
}

/** Card chrome. Only the frame changes between variants; the contents don't. */
const SHELL_CLASS: Record<ChatVariant, string> = {
  floating:
    "relative flex h-full w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-[720px] sm:max-h-[88vh] sm:w-[26rem] sm:rounded-3xl sm:border sm:border-black/10",
  // Shorter on phones so the card doesn't swallow the whole screen; taller on
  // desktop where there's room to actually read the conversation. Header,
  // disclaimer strip and composer take ~250px of this on a narrow screen, so
  // going much below 560 leaves the message list too cramped to follow.
  inline:
    "relative flex h-[560px] w-full flex-col overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm sm:h-[600px]",
};

export default function ChatConversation({
  variant,
  onClose,
}: {
  variant: ChatVariant;
  /** Floating only. Omitted inline, where the conversation is always open. */
  onClose?: () => void;
}) {
  const { t, locale } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [step, setStep] = useState<UiStep>("chat");
  const [track, setTrack] = useState<ChatTrack>("unset");
  const [estimate, setEstimate] = useState<EstimateDetails | null>(null);
  /** Photos of past jobs, by the message they sit under. Kept out of `messages`,
   *  which is sent to the AI. */
  const [jobPhotos, setJobPhotos] = useState<Record<string, string>>({});
  const [brief, setBrief] = useState<ProjectBrief | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  /** Typed in either form, so the second one doesn't ask again. */
  const [contact, setContact] = useState<ContactDetails | null>(null);
  /** The estimate already emailed. A new price can be asked for again. */
  const [emailedToken, setEmailedToken] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  // Set once the visitor has given an email after their free estimates (see
  // src/lib/chatRateLimit.ts). Kept in localStorage so a reload doesn't ask again.
  const [unlockToken, setUnlockToken] = useState<string | null>(null);
  /** The conversation as it stood when the email step interrupted it. */
  const pendingHistoryRef = useRef<ChatMessage[] | null>(null);
  useEffect(() => {
    try {
      setUnlockToken(window.localStorage.getItem(UNLOCK_STORAGE_KEY));
    } catch {
      // Storage blocked (private mode); they'll be asked again, which is fine.
    }
  }, []);
  const listRef = useRef<HTMLDivElement>(null);
  const listEndRef = useRef<HTMLDivElement>(null);
  const calculatorRef = useRef<HTMLDivElement>(null);
  /** The price message, from the estimate until the customer writes again. */
  const [priceId, setPriceId] = useState<string | null>(null);
  const priceRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Scrolling to the very bottom is right for a stream of short bubbles, but
  // wrong when the tall calculator card is on screen — it pushes the card's
  // own heading and postal-code field above the visible area. When it's
  // showing, align to its top instead. The same goes for a new estimate: with
  // the photos under it, the bottom would hide the price itself.
  //
  // Inline can't use scrollIntoView: the card sits in page flow, so scrolling a
  // bubble into view would drag the whole window down mid-conversation. There
  // the list is scrolled directly and the page stays where the reader left it.
  useEffect(() => {
    if (variant === "inline") {
      const list = listRef.current;
      if (!list) return;
      const start = calculatorRef.current ?? priceRef.current;
      const top = start ? start.offsetTop - 12 : list.scrollHeight;
      list.scrollTo({ top, behavior: "smooth" });
      return;
    }

    const start = calculatorRef.current ?? priceRef.current;
    (start ?? listEndRef.current)?.scrollIntoView({
      behavior: "smooth",
      block: start ? "start" : "end",
    });
  }, [messages, step, track, estimate, priceId, variant]);

  function pushAssistant(content: string): string {
    const id = nextId();
    setMessages((prev) => [...prev, { id, role: "assistant", content }]);
    return id;
  }

  // Handyman is a UI-only branch (no AI round trip needed to pick it) — once
  // chosen, explain the flat-rate model and let the calculator below do the math.
  function handleSelectTrack(value: "handyman" | "renovation") {
    setTrack(value);
    if (value === "handyman") pushAssistant(t.chat.handyman.intro);
  }

  function handleHandymanCalculate(hours: number, tripFee: TripFeeOutcome) {
    const calc = calculateHandymanEstimate(hours);
    const lines: EstimateLine[] = [
      {
        name: t.chat.handyman.labourLabel,
        quantity: calc.billedHours,
        unit: "h",
        total: formatCentsPrecise(calc.labourCents),
        laborHours: calc.billedHours,
      },
    ];

    // Trip fee is taxable the same as labour, so it's folded into one
    // combined subtotal/tax rather than taxed twice separately.
    let taxableCents = calc.labourCents;
    if (tripFee && tripFee.cents > 0) {
      lines.push({
        name: tripFee.trafficMultiplier > 1 ? `${t.chat.handyman.tripFeeLabel} (${t.chat.handyman.tripFeeTrafficNote})` : t.chat.handyman.tripFeeLabel,
        quantity: tripFee.billableRoundTripKm,
        unit: "km",
        total: formatCentsPrecise(tripFee.cents),
        laborHours: 0,
      });
      taxableCents += tripFee.cents;
    }
    const tax = calculateTax(taxableCents);

    const scopeSummary =
      locale === "fr"
        ? `Travail de bricolage — environ ${calc.billedHours} h de main-d'œuvre (minimum de 2 h)${
            tripFee ? `, code postal ${tripFee.postalCode}` : ""
          }. Matériaux facturés séparément, au coût réel.`
        : `Handyman job — approx. ${calc.billedHours} hour(s) of labour (2-hour minimum applied)${
            tripFee ? `, postal code ${tripFee.postalCode}` : ""
          }. Materials billed separately, at cost.`;

    const details: EstimateDetails = {
      scopeSummary,
      low: formatCents(taxableCents),
      expected: formatCents(taxableCents),
      high: formatCents(taxableCents),
      lines,
      subtotal: formatCentsPrecise(taxableCents),
      gst: formatCentsPrecise(tax.gstCents),
      qst: formatCentsPrecise(tax.qstCents),
      total: formatCentsPrecise(tax.totalCents),
      totalLaborHours: calc.billedHours,
      estimatedWorkDays: 1,
      exclusions: [t.chat.handyman.materialsNote],
    };

    setEstimate(details);
    pushAssistant(`${t.chat.handyman.estimateIntro} ${formatCents(calc.labourCents)}`);
    if (tripFee && tripFee.cents > 0) {
      pushAssistant(`${t.chat.handyman.tripFeeLabel}: ${formatCents(tripFee.cents)}`);
    } else if (tripFee === null) {
      pushAssistant(t.chat.handyman.tripFeeNotConfigured);
    }
    pushAssistant(`${t.chat.handyman.estimatedTotalLabel}: ${formatCents(taxableCents)}`);
    pushAssistant(t.chat.handyman.materialsNote);
    pushAssistant(t.chat.handyman.describePrompt);
  }

  function pushError() {
    pushAssistant(
      locale === "fr"
        ? "Désolé, une erreur est survenue. Veuillez réessayer."
        : "Sorry, something went wrong. Please try again.",
    );
  }

  async function sendToAI(text: string, imageDataUrl?: string) {
    const userMessage: ChatMessage = { id: nextId(), role: "user", content: text, imageDataUrl };
    const history = [...messages, userMessage];
    setPriceId(null);
    setMessages(history);
    await streamHistory(history, unlockToken);
  }

  function rememberUnlock(token: string) {
    setUnlockToken(token);
    try {
      window.localStorage.setItem(UNLOCK_STORAGE_KEY, token);
    } catch {
      // Not fatal; the token still works for this visit.
    }
  }

  /** After the email step: send the message that was waiting, as it was. */
  async function handleUnlocked(token: string) {
    rememberUnlock(token);
    setStep("chat");
    pushAssistant(locale === "fr" ? "Merci! On continue." : "Thanks! Let's keep going.");
    const pending = pendingHistoryRef.current;
    pendingHistoryRef.current = null;
    if (pending) await streamHistory(pending, token);
  }

  async function streamHistory(history: ChatMessage[], token: string | null) {
    setIsSending(true);

    const assistantId = nextId();
    let assistantStarted = false;

    try {
      await streamChat(
        history.map((m) => ({ role: m.role, content: m.content, imageDataUrl: m.imageDataUrl })),
        locale,
        track === "handyman" ? "handyman" : "renovation",
        token,
        (event) => {
          if (event.type === "text") {
            if (!assistantStarted) {
              assistantStarted = true;
              setMessages((prev) => [...prev, { id: assistantId, role: "assistant", content: event.text }]);
            } else {
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + event.text } : m)),
              );
            }
          } else if (event.type === "estimate") {
            const { type: _t, ...details } = event;
            void _t;
            setEstimate(details);
            setPriceId(pushAssistant(`${t.chat.estimate.intro} ${event.low} – ${event.high}`));
            if (event.riskNote) pushAssistant(event.riskNote);
            const disclaimerId = pushAssistant(t.chat.estimate.disclaimer);
            const photoId = event.jobPhotoId;
            if (photoId) setJobPhotos((prev) => ({ ...prev, [disclaimerId]: photoId }));
            // One closing message either way: another bubble would push the
            // price itself out of view.
            pushAssistant(event.breakdownToken ? t.chat.breakdown.offer : t.chat.leadCapture.questionsPrompt);
            // Keep the chat open so the customer can ask questions. The form is
            // opened later — either by the collect_contact tool once they're
            // ready, or by the manual "Leave my details" button.
          } else if (event.type === "collectContact") {
            // Internal only — the brief is never rendered in the chat. It is
            // the AI's handover note to the owner, and reading "customer
            // seemed unsure" back to the customer would be absurd.
            if (event.brief) setBrief(event.brief);
            setStep("leadCapture");
          } else if (event.type === "error") {
            pushError();
          } else if (event.type === "emailRequired") {
            // Past the free estimates for today. Explain why before asking.
            pushAssistant(
              locale === "fr"
                ? "Vous avez utilisé vos 5 estimations gratuites. Pour garder cet outil gratuit pour tous et bloquer les abus automatisés, entrez votre courriel pour continuer. Nous ne l'utiliserons pour rien d'autre, sauf si vous cochez la case pour avoir de nos nouvelles."
                : "You've used your 5 free estimates. To keep this tool free for everyone and stop automated abuse, enter your email to keep going. We won't use it for anything else unless you tick the box to hear from us.",
            );
            pendingHistoryRef.current = history;
            setStep("emailGate");
            return;
          } else if (event.type === "rateLimited") {
            // The hard daily cap. Don't lose the lead over it: say so plainly
            // and open the contact form so they can still be called back.
            pushAssistant(
              locale === "fr"
                ? "Vous avez atteint la limite d'estimations pour aujourd'hui. Réessayez demain, ou laissez vos coordonnées ci-dessous et nous vous rappellerons."
                : "You've reached today's estimate limit. Please try again tomorrow, or leave your details below and we'll call you back.",
            );
            setStep("leadCapture");
          }
        },
      );
    } catch (err) {
      console.error("[chat] stream failed:", err);
      pushError();
    } finally {
      setIsSending(false);
    }
  }

  async function handlePhotoFile(file: File) {
    // Re-encode before the photo goes anywhere. A phone photo carries the GPS
    // coordinates of the customer's home in its EXIF; this drops them on the
    // device rather than trusting the server to remove them later.
    try {
      const dataUrl = await stripImageMetadata(file);
      sendToAI(t.chat.photoAttached, dataUrl);
    } catch (err) {
      console.error("[chat] could not process photo:", err);
      pushAssistant(t.chat.photoFailed);
    }
  }

  function handleSend() {
    const text = inputValue.trim();
    if (!text || isSending) return;
    setInputValue("");
    sendToAI(text);
  }

  /** Send what they typed, with everything the chat learned about the job. */
  function postLead(data: LeadFormData, purpose?: "breakdown") {
    // Which campaign this session landed from, if any. Omitted entirely when
    // nothing was captured so the server keeps its "website" default — the
    // pipeline's baseline value must stay what it has always been.
    const leadSource = leadSourceFor("chat");

    return fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        purpose,
        breakdownToken: estimate?.breakdownToken,
        ...(leadSource ? { source: leadSource } : {}),
        locale,
        scopeSummary: estimate?.scopeSummary,
        projectBrief: brief,
        customerNotes: messages
          .filter((m) => m.role === "user" && m.content && m.content !== t.chat.photoAttached)
          .map((m) => m.content)
          .join("\n"),
        // Photos were only ever sent to Claude to judge scope; they never
        // reached the owner, which defeats the point of asking for them.
        //
        // Capped HERE, in the browser, not just on the server. The platform
        // rejects an oversized request body at the edge, which means the route
        // handler never runs and its own "fail loudly" path never fires — the
        // lead just vanishes. A customer photographing ten rooms of water
        // damage is exactly the lead you least want to lose, so the trimming
        // has to happen before the request is sent.
        photos: selectPhotosToSend(
          messages.flatMap((m) => (m.role === "user" && m.imageDataUrl ? [m.imageDataUrl] : [])),
        ),
        estimateLow: estimate?.low,
        estimateHigh: estimate?.high,
        estimateExpected: estimate?.expected,
        estimateRisk: estimate?.risk,
        lines: estimate?.lines,
        subtotal: estimate?.subtotal,
        gst: estimate?.gst,
        qst: estimate?.qst,
        total: estimate?.total,
        totalLaborHours: estimate?.totalLaborHours,
        estimatedWorkDays: estimate?.estimatedWorkDays,
        exclusions: estimate?.exclusions,
      }),
    });
  }

  /** The line by line estimate, by email. The chat stays open afterwards. */
  async function handleBreakdownSubmit(data: LeadFormData) {
    const token = estimate?.breakdownToken ?? null;
    const res = await postLead(data, "breakdown");
    const saved = (await res.json().catch(() => null)) as {
      reference?: string | null;
      breakdownSent?: boolean;
      unlockToken?: string;
    } | null;

    setContact({ name: data.name, phone: data.phone, email: data.email });
    if (saved?.unlockToken) rememberUnlock(saved.unlockToken);
    // Never "it's on its way" unless it is. The form stays open to try again.
    if (!saved?.breakdownSent) {
      pushAssistant(t.chat.breakdown.failed);
      return;
    }
    setEmailedToken(token);
    // Without repeating the address: everything in the chat goes to the AI with
    // the next message, and it has no use for a customer's email.
    pushAssistant(t.chat.breakdown.success);
    if (saved.reference) {
      pushAssistant(t.chat.leadCapture.reference.replace("{ref}", formatReference(saved.reference)));
    }
    setStep("chat");
  }

  async function handleLeadSubmit(data: LeadFormData) {
    const res = await postLead(data);

    // Only claim success when the lead actually reached someone. Telling a
    // customer we'll be in touch when nothing was recorded is worse than
    // showing an error — they stop chasing and wait for a call that can't come.
    if (!res.ok) {
      pushAssistant(t.chat.leadCapture.failed);
      return;
    }

    pushAssistant(t.chat.leadCapture.success);

    // The reference arrives from the route rather than being made here: it is
    // the value that actually reached the database, so a customer is never read
    // a number Ana would fail to find. Absent (storage off, migration pending)
    // means no second message at all — better silence than a number that looks
    // official and resolves to nothing.
    const saved = (await res.json().catch(() => null)) as { reference?: string | null } | null;
    if (saved?.reference) {
      pushAssistant(t.chat.leadCapture.reference.replace("{ref}", formatReference(saved.reference)));
    }

    setLeadSubmitted(true);
    setStep("done");
  }

  function handleSkipLead() {
    setStep("done");
  }

  // Offered until this estimate has been emailed, or a visit is booked (whose
  // confirmation carries it). Still there after "Maybe later" to a visit.
  const offerBreakdown =
    Boolean(estimate?.breakdownToken) &&
    estimate?.breakdownToken !== emailedToken &&
    !leadSubmitted &&
    (step === "chat" || step === "done");
  const offerVisit = Boolean(estimate) && step === "chat" && !leadSubmitted;

  return (
    <div className={SHELL_CLASS[variant]}>
      <div
        className="relative overflow-hidden px-5 pb-3 pt-4 text-white"
        style={{ background: "linear-gradient(135deg, #2B5C9E 0%, #1F4677 100%)" }}
      >
        {/* Whisper of Quebec blue/white depth — same restrained-gradient
            technique used on the About page's service-area card. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(70% 60% at 10% -10%, rgba(255,255,255,0.18), transparent 55%), radial-gradient(60% 70% at 100% 120%, rgba(0,61,165,0.4), transparent 60%)",
          }}
        />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/vision-ai-mark.png" alt="" className="h-5 w-5 object-contain" />
            </span>
            <div>
              <p className="font-heading text-sm font-bold">{t.chat.title}</p>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-green-soft" />
                <span className="text-[11px] font-medium text-white/70">{t.chat.subtitle}</span>
              </span>
            </div>
          </div>
          {/* Inline has nowhere to close to — the conversation is the page. */}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/15 hover:text-white"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <p className="border-b border-black/5 bg-brand-blue-light/50 px-5 py-2 text-[11px] leading-snug text-charcoal/70">
        {t.chat.disclaimer}
      </p>

      <div
        ref={listRef}
        className="relative flex-1 space-y-3 overflow-y-auto px-4 py-4"
        style={{ background: "linear-gradient(180deg, #FFFFFF 0%, #EAF1FB 100%)" }}
      >
        {/* Rendered live from the current translation instead of stored in
            state, so it switches instantly if the site language changes —
            even if the chat was opened (and this greeting shown) earlier
            under a different language. It's also intentionally excluded
            from `messages`, so it's never sent to Claude as fake history. */}
        <MessageBubble message={{ id: "welcome", role: "assistant", content: t.chat.welcome }} />

        {messages.map((m) => (
          <Fragment key={m.id}>
            {/* Tells the scroll effect above where the newest price is. */}
            <div ref={m.id === priceId ? priceRef : undefined} className="scroll-mt-3">
              <MessageBubble message={m} />
            </div>
            {jobPhotos[m.id] && <JobPhotos id={jobPhotos[m.id]} />}
          </Fragment>
        ))}

        {step === "chat" && track === "unset" && messages.length === 0 && !isSending && (
          <OptionRow
            options={[
              { value: "handyman", label: t.chat.track.handyman },
              { value: "renovation", label: t.chat.track.renovation },
            ]}
            onSelect={(value) => handleSelectTrack(value as "handyman" | "renovation")}
          />
        )}

        {step === "chat" && track === "renovation" && messages.length === 0 && !isSending && (
          <OptionRow
            options={[
              { value: "waterDamage", label: t.chat.projectType.waterDamage },
              { value: "flooring", label: t.chat.projectType.flooring },
              { value: "kitchenBath", label: t.chat.projectType.kitchenBath },
              { value: "interior", label: t.chat.projectType.interior },
              { value: "basements", label: t.chat.projectType.basements },
              { value: "repairs", label: t.chat.projectType.repairs },
            ]}
            onSelect={(_, label) => sendToAI(label)}
          />
        )}

        {step === "chat" && track === "handyman" && !estimate && (
          <div ref={calculatorRef} className="scroll-mt-2">
            <HandymanCalculator onCalculate={handleHandymanCalculate} />
          </div>
        )}

        <div ref={listEndRef} />
      </div>

      {step === "emailGate" ? (
        <EmailGateForm onUnlocked={handleUnlocked} />
      ) : step === "breakdown" ? (
        <LeadCaptureForm
          key="breakdown"
          purpose="breakdown"
          initial={contact}
          onSubmit={handleBreakdownSubmit}
          onSkip={() => setStep("chat")}
        />
      ) : step === "leadCapture" && !leadSubmitted ? (
        <LeadCaptureForm
          key="visit"
          initial={contact}
          leadSource={leadSourceFor("chat")}
          onSubmit={handleLeadSubmit}
          onSkip={handleSkipLead}
        />
      ) : (
        <div className="relative border-t border-black/10 bg-white">
          {/* Once an estimate exists, offer the line by line email and the
              visit as explicit next steps — but keep the chat input below
              them so the customer can still ask questions first. */}
          {(offerBreakdown || offerVisit) && (
            <div className="flex">
              {offerBreakdown && (
                <button
                  type="button"
                  onClick={() => setStep("breakdown")}
                  className="flex-1 cursor-pointer bg-brand-blue px-3 py-2.5 text-sm font-bold leading-snug text-white transition-colors hover:bg-brand-blue-dark"
                >
                  {t.chat.breakdown.button}
                </button>
              )}
              {offerVisit && (
                <button
                  type="button"
                  onClick={() => setStep("leadCapture")}
                  className="flex-1 cursor-pointer bg-brand-green px-3 py-2.5 text-sm font-bold leading-snug text-white transition-colors hover:bg-brand-green-dark"
                >
                  {t.chat.leadCapture.getDetails}
                </button>
              )}
            </div>
          )}
          {/* Persistent, model-independent nudge to attach a photo — shown
              while gathering scope, before an estimate exists. */}
          {step === "chat" && !estimate && (
            <p className="px-4 pt-2.5 text-[11px] leading-snug text-charcoal/70">
              {t.chat.photoHint}
            </p>
          )}
          <div className="flex items-center gap-2 p-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handlePhotoFile(file);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSending}
              aria-label={t.chat.uploadLabel}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-brand-blue/60 transition-all hover:scale-105 hover:bg-brand-blue-light hover:text-brand-blue disabled:cursor-not-allowed disabled:opacity-40"
            >
              <PaperclipIcon />
            </button>
            {/* Deliberately NOT disabled while sending. Disabling a focused
                input makes the browser blur it, and it doesn't regain focus
                when re-enabled — which forced the user to click back into the
                field after every reply. The send button and Enter handler
                already guard against sending mid-stream, so the field can
                stay active and keep focus (and let them pre-type). */}
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSend();
              }}
              placeholder={t.chat.placeholder}
              className="flex-1 rounded-xl border border-black/10 bg-black/[0.02] px-4 py-2 text-base outline-none transition-colors placeholder:text-charcoal/40 focus:border-brand-blue focus:bg-white"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={isSending}
              aria-label={t.chat.send}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-brand-green text-white shadow-lg transition-all hover:scale-110 hover:bg-brand-green-dark active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <SendIcon />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex items-end gap-2 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/vision-ai-mark.png" alt="" className="h-4.5 w-4.5 object-contain" />
        </span>
      )}
      <div
        className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
          isUser
            ? "rounded-br-sm bg-brand-blue text-white"
            : "rounded-bl-sm border border-black/5 bg-white text-charcoal shadow-sm"
        }`}
      >
        {message.imageDataUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={message.imageDataUrl}
            alt="Uploaded project photo"
            className="mb-1.5 max-h-40 w-full rounded-lg object-cover"
          />
        )}
        {message.content}
      </div>
    </div>
  );
}

function OptionRow({
  options,
  onSelect,
}: {
  options: { value: string; label: string }[];
  onSelect: (value: string, label: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onSelect(opt.value, opt.label)}
          className="cursor-pointer rounded-full border border-brand-blue/30 bg-white px-3.5 py-1.5 text-xs font-bold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white"
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}


function PaperclipIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path
        d="M17 8.5 9.5 16a3 3 0 1 1-4.2-4.2L13 4a2 2 0 1 1 2.8 2.8l-7.6 7.6a1 1 0 1 1-1.4-1.4l7-7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 11.5 21 3l-5.5 18-4-7.5-8.5-2Z" />
    </svg>
  );
}
