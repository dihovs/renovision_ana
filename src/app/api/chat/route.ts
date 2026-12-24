import Anthropic from "@anthropic-ai/sdk";
import { calculateEstimate, formatCents, formatCentsPrecise } from "@/lib/estimator/calculate";
import type { ScopeLine } from "@/lib/estimator/types";
import { assessRisk, customerRiskNote } from "@/lib/estimator/risk";
import { createBreakdownToken } from "@/lib/estimator/breakdownToken";
import { matchJobPhoto } from "@/lib/jobPhotos";
import { sanitizeBrief } from "@/lib/projectBrief";
import { checkEstimatorGate, recordEstimate } from "@/lib/chatRateLimit";
import { CHAT_TOOLS, HANDYMAN_CHAT_TOOLS, buildSystemPrompt, type ChatTrack } from "./chatTools";

export const runtime = "nodejs";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);
const MAX_TOOL_ROUNDS = 4;

/** The image types and shape Claude can be sent, or null for anything else. */
function usableImage(dataUrl: string | undefined): RegExpExecArray | null {
  const match = dataUrl ? /^data:([^;]+);base64,(.+)$/.exec(dataUrl) : null;
  return match && ALLOWED_IMAGE_TYPES.has(match[1]) ? match : null;
}

type IncomingMessage = {
  role: "user" | "assistant";
  content: string;
  imageDataUrl?: string;
};

function toAnthropicMessage(message: IncomingMessage): Anthropic.MessageParam {
  const content: Anthropic.ContentBlockParam[] = [];

  const match = usableImage(message.imageDataUrl);
  if (match) {
    content.push({
      type: "image",
      source: {
        type: "base64",
        media_type: match[1] as "image/jpeg" | "image/png" | "image/gif" | "image/webp",
        data: match[2],
      },
    });
  }

  content.push({ type: "text", text: message.content || "(photo attached)" });
  return { role: message.role, content };
}

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      { error: "Chat is not configured. Set ANTHROPIC_API_KEY to enable it." },
      { status: 503 },
    );
  }

  const body = (await request.json()) as {
    messages?: IncomingMessage[];
    locale?: "en" | "fr";
    track?: ChatTrack;
    /** Returned by /api/chat/unlock once the visitor has given an email. */
    unlockToken?: string;
  };
  const incoming = Array.isArray(body.messages) ? body.messages : [];
  const locale = body.locale === "fr" ? "fr" : "en";
  const track: ChatTrack = body.track === "handyman" ? "handyman" : "renovation";

  if (incoming.length === 0) {
    return Response.json({ error: "No messages provided." }, { status: 400 });
  }

  // Free estimates, the email step and the hard daily cap — see
  // src/lib/chatRateLimit.ts. Checked after the cheap validation so malformed
  // requests don't count against a visitor.
  const gate = await checkEstimatorGate(request, body.unlockToken);
  if (gate.status === "email_required") {
    return Response.json({ error: "email_required" }, { status: 403 });
  }
  if (gate.status === "blocked") {
    return Response.json(
      { error: "rate_limited", retryAfterSeconds: gate.retryAfterSeconds },
      { status: 429, headers: { "Retry-After": String(gate.retryAfterSeconds) } },
    );
  }

  const client = new Anthropic();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      function emit(event: Record<string, unknown>) {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      }

      try {
        let turnMessages: Anthropic.MessageParam[] = incoming.map(toAnthropicMessage);

        for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
          const messageStream = client.messages.stream({
            // Haiku 4.5 is the cheapest tier ($1/$5 per M) and handles this
            // catalog-driven chat estimator well. No thinking parameter: Haiku
            // 4.5 runs without thinking when it's omitted, which is what we want
            // for a fast, low-cost chat (and it doesn't accept the adaptive/
            // disabled thinking config the newer models use).
            model: "claude-haiku-4-5",
            max_tokens: 2048,
            system: [
              {
                type: "text",
                text: buildSystemPrompt(locale, track),
                cache_control: { type: "ephemeral" },
              },
            ],
            tools: track === "handyman" ? HANDYMAN_CHAT_TOOLS : CHAT_TOOLS,
            messages: turnMessages,
          });

          messageStream.on("text", (delta) => emit({ type: "text", text: delta }));

          const finalMessage = await messageStream.finalMessage();
          turnMessages = [...turnMessages, { role: "assistant", content: finalMessage.content }];

          if (finalMessage.stop_reason !== "tool_use") break;

          const toolResults: Anthropic.ToolResultBlockParam[] = [];
          for (const block of finalMessage.content) {
            if (block.type !== "tool_use") continue;

            if (block.name === "build_estimate") {
              const input = block.input as {
                scopeSummary?: string;
                lines?: { itemCode?: string; quantity?: number }[];
                riskFactors?: unknown;
              };
              const scope: ScopeLine[] = (input.lines ?? [])
                .filter((l): l is { itemCode: string; quantity: number } =>
                  typeof l.itemCode === "string" && typeof l.quantity === "number",
                )
                .map((l) => ({ itemCode: l.itemCode, quantity: l.quantity }));

              // Claude names the unknowns; the percentages live in risk.ts.
              const hasPhoto = incoming.some((m) => m.role === "user" && usableImage(m.imageDataUrl));
              const risk = assessRisk(input.riskFactors, hasPhoto);
              const result = calculateEstimate(scope, risk.shiftPercent);
              if (result.lines.length > 0) await recordEstimate(request);

              // Lets the customer ask for this estimate line by line, by email.
              // Null, and never offered, when the site couldn't send it.
              const breakdownToken = process.env.RESEND_API_KEY
                ? createBreakdownToken({
                    scope: result.lines.map((l) => ({ itemCode: l.itemCode, quantity: l.quantity })),
                    risk,
                    scopeSummary: typeof input.scopeSummary === "string" ? input.scopeSummary : "",
                  })
                : null;

              // The customer sees only the range; the itemized breakdown and
              // tax math ride along so the widget can forward them to the lead
              // email (so the owner sees exactly what the estimator calculated).
              emit({
                type: "estimate",
                scopeSummary: input.scopeSummary ?? "",
                low: formatCents(result.lowCents),
                expected: formatCents(result.expectedCents),
                high: formatCents(result.highCents),
                risk,
                riskNote: result.lines.length > 0 ? customerRiskNote(risk, locale) : null,
                lines: result.lines.map((l) => ({
                  name: l.name,
                  quantity: l.quantity,
                  unit: l.unit,
                  total: formatCentsPrecise(l.lineTotalCents),
                  laborHours: l.laborHours,
                })),
                subtotal: formatCentsPrecise(result.subtotalCents),
                gst: formatCentsPrecise(result.gstCents),
                qst: formatCentsPrecise(result.qstCents),
                total: formatCentsPrecise(result.totalCents),
                totalLaborHours: result.totalLaborHours,
                estimatedWorkDays: result.estimatedWorkDays,
                exclusions: result.exclusions,
                breakdownToken,
                jobPhotoId: matchJobPhoto(result.lines, String(input.scopeSummary ?? "")),
              });

              // Claude gets only a terse confirmation — not the dollar figures,
              // so it can't restate them (they're shown to the customer directly).
              const note =
                result.lines.length === 0
                  ? "No valid catalog items were priced. Ask the customer for a clearer scope."
                  : `Priced ${result.lines.length} line item(s). The range is now shown to the customer, with the reason if it starts higher or lower. Confirm the estimate is ready in one short sentence without restating any dollar figures.`;
              const sizeNote =
                result.lines.length > 0 && risk.factors.includes("size_uncertain")
                  ? " In that sentence, also say which size you assumed, so the customer can correct it."
                  : "";
              const unknownNote = result.unknownItemCodes.length
                ? ` Ignored unknown item codes: ${result.unknownItemCodes.join(", ")} — do not invent codes.`
                : "";
              toolResults.push({
                type: "tool_result",
                tool_use_id: block.id,
                content: note + sizeNote + unknownNote,
              });
            } else if (block.name === "collect_contact") {
              // The brief rides along with the form-open event. It is never
              // shown to the customer — it is an internal handover note, and
              // the owner's copy of "no water damage reported" is not something
              // to read back to the person who said it.
              const input = block.input as { brief?: unknown };
              emit({ type: "collectContact", brief: sanitizeBrief(input.brief) });
              toolResults.push({
                type: "tool_result",
                tool_use_id: block.id,
                content:
                  "The contact form is now open for the customer to fill in. Acknowledge briefly (one sentence) and do not ask for the details yourself.",
              });
            } else {
              toolResults.push({
                type: "tool_result",
                tool_use_id: block.id,
                content: "Unknown tool.",
                is_error: true,
              });
            }
          }
          turnMessages = [...turnMessages, { role: "user", content: toolResults }];
        }

        emit({ type: "done" });
      } catch (err) {
        console.error("[chat] request failed:", err);
        emit({ type: "error", message: "Something went wrong." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
