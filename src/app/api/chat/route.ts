// TEMPORARY demo branch, never merge: a fixed sample estimate, no AI call.
import { calculateEstimate, formatCents, formatCentsPrecise } from "@/lib/estimator/calculate";
import { assessRisk, customerRiskNote } from "@/lib/estimator/risk";
import { createBreakdownToken } from "@/lib/estimator/breakdownToken";
import { demoEstimate } from "@/lib/demoEstimate";
import { matchJobPhoto } from "@/lib/jobPhotos";

export async function POST(request: Request) {
  process.env.RATE_LIMIT_SECRET ??= "demo";
  const { locale, messages } = (await request.json()) as { locale: "en" | "fr"; messages: unknown[] };
  const fr = locale === "fr";
  const events: Record<string, unknown>[] = [];
  if (messages.length === 1) {
    events.push({
      type: "text",
      text: fr
        ? "(Démo, réponse fixe) Merci! Votre estimation est prête, pour une salle de bain d'environ 5 x 8 pi."
        : "(Demo, fixed answer) Thanks! Your estimate is ready, for a bathroom of about 5 x 8 ft.",
    });
    const { scope, scopeSummary } = demoEstimate(locale);
    const risk = assessRisk(["subfloor_unknown"], false);
    const result = calculateEstimate(scope, risk.shiftPercent);
    events.push({
      type: "estimate",
      scopeSummary,
      low: formatCents(result.lowCents),
      expected: formatCents(result.expectedCents),
      high: formatCents(result.highCents),
      risk,
      riskNote: customerRiskNote(risk, locale),
      lines: result.lines.map((l) => ({
        name: l.name, quantity: l.quantity, unit: l.unit,
        total: formatCentsPrecise(l.lineTotalCents), laborHours: l.laborHours,
      })),
      subtotal: formatCentsPrecise(result.subtotalCents),
      gst: formatCentsPrecise(result.gstCents),
      qst: formatCentsPrecise(result.qstCents),
      total: formatCentsPrecise(result.totalCents),
      totalLaborHours: result.totalLaborHours,
      estimatedWorkDays: result.estimatedWorkDays,
      exclusions: result.exclusions,
      breakdownToken: createBreakdownToken({ scope, risk, scopeSummary }),
      jobPhotoId: matchJobPhoto(result.lines, scopeSummary),
    });
  } else {
    events.push({ type: "text", text: fr ? "(Démo, réponse fixe) Bonne question!" : "(Demo, fixed answer) Good question!" });
  }
  events.push({ type: "done" });
  return new Response(events.map((e) => JSON.stringify(e)).join("\n") + "\n", {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8" },
  });
}
