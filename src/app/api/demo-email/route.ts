// TEMPORARY demo branch, never merge: shows the emails the leads route would send.
import { createBreakdownToken } from "@/lib/estimator/breakdownToken";
import { calculateEstimate, formatCents, formatCentsPrecise } from "@/lib/estimator/calculate";
import { assessRisk } from "@/lib/estimator/risk";
import { demoEstimate, demoMail } from "@/lib/demoEstimate";
import { POST } from "../leads/route";

export async function GET(request: Request) {
  process.env.RATE_LIMIT_SECRET ??= "demo";
  const q = new URL(request.url).searchParams;
  const locale = q.get("lang") === "en" ? "en" : "fr";
  demoMail.length = 0;
  const { scope, scopeSummary } = demoEstimate(locale);
  const risk = assessRisk(["subfloor_unknown"], false);
  const r = calculateEstimate(scope, risk.shiftPercent);
  await POST(
    new Request(request.url, {
      method: "POST",
      body: JSON.stringify({
        purpose: q.get("kind") === "visit" ? undefined : "breakdown",
        breakdownToken: createBreakdownToken({ scope, risk, scopeSummary }),
        name: "Marie", phone: q.get("kind") === "visit" ? "514 555 2210" : "",
        email: "marie@example.com", locale, scopeSummary, estimateRisk: risk,
        estimateLow: formatCents(r.lowCents), estimateHigh: formatCents(r.highCents), estimateExpected: formatCents(r.expectedCents),
        lines: r.lines.map((l) => ({ name: l.name, quantity: l.quantity, unit: l.unit, total: formatCentsPrecise(l.lineTotalCents), laborHours: l.laborHours })),
        subtotal: formatCentsPrecise(r.subtotalCents), gst: formatCentsPrecise(r.gstCents), qst: formatCentsPrecise(r.qstCents),
        total: formatCentsPrecise(r.totalCents), totalLaborHours: r.totalLaborHours, estimatedWorkDays: r.estimatedWorkDays,
      }),
    }),
  );
  const mail = demoMail[q.get("who") === "owner" ? 0 : 1];
  return new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${mail.subject}</title><body style="margin:0;padding:20px;background:#fff">${mail.html}`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}
