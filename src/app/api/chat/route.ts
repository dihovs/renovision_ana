// TEMPORARY demo branch, never merge: fixed sample estimates, no AI call.
import { calculateEstimate, formatCents, formatCentsPrecise } from "@/lib/estimator/calculate";
import { assessRisk, customerRiskNote } from "@/lib/estimator/risk";
import { matchJobPhoto } from "@/lib/jobPhotos";

const S = {
  water: [["RST-EMERG", 1], ["RST-EXTRACT", 300], ["RST-DEHUM", 5], ["DEM-DRYWALL", 120], ["DW-INST-12", 120]],
  floor: [["DEM-LAM", 300], ["FLR-UNDERLAY", 300], ["FLR-LAM-INST", 300], ["TRIM-BASE-INST", 80]],
  bath: [["BND-BATH-STD", 1]],
  interior: [["DW-INST-12", 60], ["DW-TAPE-L4", 60], ["PNT-WALL-2", 200]],
  basement: [["FRM-WALL-2X4", 80], ["DW-INST-12", 900], ["DW-TAPE-L4", 900], ["PNT-WALL-2", 900], ["FLR-LVP-INST", 600]],
  repairs: [["TILE-WALL-STD", 60], ["TILE-WP-WALL", 60]],
} as Record<string, [string, number][]>;

const PICK: [RegExp, string, string][] = [
  [/water|eau/i, "water", "water damage"],
  [/floor|plancher/i, "floor", "new floor"],
  [/kitchen|cuisine/i, "bath", "bathroom"],
  [/basement|sous-sol/i, "basement", "basement"],
  [/repair|réparation/i, "repairs", "bathtub tile"],
  [/./, "interior", "wall"],
];

export async function POST(request: Request) {
  const { locale, messages } = (await request.json()) as { locale: "en" | "fr"; messages: { content: string }[] };
  const fr = locale === "fr";
  const [, key, summary] = PICK.find(([re]) => re.test(messages[messages.length - 1].content || "x"))!;
  const risk = assessRisk([], false);
  const result = calculateEstimate(S[key].map(([itemCode, quantity]) => ({ itemCode, quantity })), risk.shiftPercent);
  const events = [
    { type: "text", text: fr ? "(Démo, réponse fixe) Votre estimation est prête." : "(Demo, fixed answer) Your estimate is ready." },
    {
      type: "estimate",
      scopeSummary: summary,
      low: formatCents(result.lowCents),
      expected: formatCents(result.expectedCents),
      high: formatCents(result.highCents),
      risk,
      riskNote: customerRiskNote(risk, locale),
      lines: [],
      subtotal: formatCentsPrecise(result.subtotalCents),
      gst: "",
      qst: "",
      total: formatCentsPrecise(result.totalCents),
      totalLaborHours: result.totalLaborHours,
      estimatedWorkDays: result.estimatedWorkDays,
      exclusions: [],
      jobPhotoId: matchJobPhoto(result.lines, summary),
    },
    { type: "done" },
  ];
  return new Response(events.map((e) => JSON.stringify(e)).join("\n") + "\n");
}
