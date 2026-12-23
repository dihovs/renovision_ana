// TEMPORARY, never merged. Runs made-up customers through both models with the
// site's own prompts, tools and price book. Touches no database, saves no lead,
// sends no text. Refuses to run in production or without the key.
import { createHash } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { buildSystemPrompt, CHAT_TOOLS, HANDYMAN_CHAT_TOOLS } from "@/app/api/chat/chatTools";
import { calculateEstimate, formatCents } from "@/lib/estimator/calculate";
import { translations } from "@/i18n/translations";
import { CUSTOMER_TOOLS, greeting, systemBlock } from "@/lib/voice/agent";
import { EST_CASES, VOICE_CASES, type EstCase, type VoiceCase } from "./cases";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const KEY_SHA256 = "1283284ee3eec6b0ab41c5c60a946e845507b872f9aa9c17dba84a6390215998";

type Cfg = { name: string; model: string; extra: Record<string, unknown>; max?: number; vmax?: number };
const CONFIGS: Record<string, Cfg> = {
  h45: { name: "h45", model: "claude-haiku-4-5", extra: {} },
  low: { name: "low", model: "claude-haiku-5-5", extra: { output_config: { effort: "low" } }, max: 4096, vmax: 200 },
  med: { name: "med", model: "claude-haiku-5-5", extra: { output_config: { effort: "medium" } }, max: 4096, vmax: 200 },
  off: { name: "off", model: "claude-haiku-5-5", extra: { thinking: { type: "disabled" }, output_config: { effort: "low" } }, max: 4096, vmax: 200 },
  lowbig: { name: "lowbig", model: "claude-haiku-5-5", extra: { output_config: { effort: "low" } }, max: 4096, vmax: 1000 },
};

// USD per million tokens, from Anthropic's pricing page, Dec 23 2026 (prompts under 100K).
const PRICE: Record<string, { in: number; cw: number; cr: number; out: number }> = {
  "claude-haiku-4-5": { in: 1, cw: 1.25, cr: 0.1, out: 5 },
  "claude-haiku-5-5": { in: 0.1, cw: 0.125, cr: 0.01, out: 0.5 },
};

type Tally = { calls: number; usd: number; usdNoCache: number; in: number; cw: number; cr: number; out: number; first: number[]; total: number[]; stops: string[] };
const newTally = (): Tally => ({ calls: 0, usd: 0, usdNoCache: 0, in: 0, cw: 0, cr: 0, out: 0, first: [], total: [], stops: [] });

async function call(client: Anthropic, cfg: Cfg, params: Record<string, unknown>, t: Tally) {
  const t0 = Date.now();
  let first = -1;
  const stream = client.messages.stream({ model: cfg.model, ...cfg.extra, ...params } as unknown as Anthropic.MessageStreamParams);
  stream.on("text", () => {
    if (first < 0) first = Date.now() - t0;
  });
  const m = await stream.finalMessage();
  const u = m.usage;
  const cw = u.cache_creation_input_tokens ?? 0;
  const cr = u.cache_read_input_tokens ?? 0;
  const p = PRICE[cfg.model];
  t.calls++;
  t.in += u.input_tokens; t.cw += cw; t.cr += cr; t.out += u.output_tokens;
  t.usd += (u.input_tokens * p.in + cw * p.cw + cr * p.cr + u.output_tokens * p.out) / 1e6;
  t.usdNoCache += ((u.input_tokens + cw + cr) * p.in + u.output_tokens * p.out) / 1e6;
  t.total.push(Date.now() - t0);
  t.stops.push(String(m.stop_reason));
  return { m, first };
}

const textOf = (m: Anthropic.Message) =>
  m.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("");

async function runEst(client: Anthropic, cfg: Cfg, c: EstCase, photo: string | null) {
  const t = newTally();
  const log: string[] = [];
  const est = translations[c.locale].chat;
  // What the browser sends back each turn: plain text only, plus its own canned lines.
  const history: { role: "user" | "assistant"; content: string; image?: string }[] = [];
  let stop = false;
  let priced = false;
  let nudges = 0;
  const NUDGE = {
    en: ["I don't know, whatever is standard. You have everything I know, please give me the estimate now.", "Yes, standard is fine. Just the estimate please.", "Yes. Estimate please."],
    fr: ["Je ne sais pas, prenez ce qui est standard. Vous avez tout ce que je sais, donnez-moi l'estimation maintenant.", "Oui, standard c'est correct. Juste l'estimation s'il vous plaît.", "Oui. L'estimation s'il vous plaît."],
  }[c.locale];
  const queue = [...c.turns];
  let afterQueued = false;
  for (let i = 0; !stop; i++) {
    if (priced && !afterQueued) {
      afterQueued = true;
      queue.length = 0;
      queue.push(...(c.after ?? []));
    }
    if (queue.length === 0) {
      if (priced || c.noEstimate || nudges >= NUDGE.length) break;
      queue.push(NUDGE[nudges++]);
    }
    history.push({ role: "user", content: queue.shift()!, ...(i === 0 && c.photo && photo ? { image: photo } : {}) });
    let messages: Anthropic.MessageParam[] = history.map((h) => ({
      role: h.role,
      content: [
        ...(h.image ? [{ type: "image" as const, source: { type: "base64" as const, media_type: "image/jpeg" as const, data: h.image } }] : []),
        { type: "text" as const, text: h.content || "(photo attached)" },
      ],
    }));
    let reply = "";
    const canned: string[] = [];
    const t0 = Date.now();
    let firstText = -1;
    for (let round = 0; round < 4; round++) {
      const before = Date.now() - t0;
      const { m, first } = await call(client, cfg, {
        max_tokens: cfg.max ?? 2048,
        system: [{ type: "text", text: buildSystemPrompt(c.locale, c.track), cache_control: { type: "ephemeral" } }],
        tools: c.track === "handyman" ? HANDYMAN_CHAT_TOOLS : CHAT_TOOLS,
        messages,
      }, t);
      if (first >= 0 && firstText < 0) firstText = before + first;
      reply += textOf(m);
      messages = [...messages, { role: "assistant", content: m.content }];
      if (m.stop_reason !== "tool_use") break;
      const results: Anthropic.ToolResultBlockParam[] = [];
      for (const b of m.content) {
        if (b.type !== "tool_use") continue;
        if (b.name === "build_estimate") {
          const input = b.input as { lines?: { itemCode?: string; quantity?: number }[] };
          const scope = (input.lines ?? [])
            .filter((l): l is { itemCode: string; quantity: number } => typeof l.itemCode === "string" && typeof l.quantity === "number")
            .map((l) => ({ itemCode: l.itemCode, quantity: l.quantity }));
          const r = calculateEstimate(scope);
          if (r.lines.length) priced = true;
          log.push(`  EST ${formatCents(r.lowCents)}-${formatCents(r.highCents)} mid ${formatCents(r.expectedCents)} :: ${scope.map((s) => `${s.itemCode}=${s.quantity}`).join(" ")}${r.unknownItemCodes.length ? " UNKNOWN " + r.unknownItemCodes.join(",") : ""}`);
          canned.push(`${est.estimate.intro} ${formatCents(r.lowCents)} – ${formatCents(r.highCents)}`, est.estimate.disclaimer, est.leadCapture.questionsPrompt);
          results.push({
            type: "tool_result", tool_use_id: b.id,
            content: (r.lines.length === 0
              ? "No valid catalog items were priced. Ask the customer for a clearer scope."
              : `Priced ${r.lines.length} line item(s). The range is now shown to the customer. Confirm the estimate is ready in one short sentence without restating any dollar figures.`) +
              (r.unknownItemCodes.length ? ` Ignored unknown item codes: ${r.unknownItemCodes.join(", ")} — do not invent codes.` : ""),
          });
        } else {
          log.push(`  FORM${typeof (b.input as { brief?: unknown }).brief === "string" ? "(STRING)" : ""} ${JSON.stringify(b.input).slice(0, 900)}`);
          stop = true;
          results.push({ type: "tool_result", tool_use_id: b.id, content: "The contact form is now open for the customer to fill in. Acknowledge briefly (one sentence) and do not ask for the details yourself." });
        }
      }
      messages = [...messages, { role: "user", content: results }];
    }
    t.first.push(firstText);
    log.push(`  A${i + 1} [${firstText}ms] ${reply.replace(/\s+/g, " ") || "(EMPTY)"}`);
    if (reply) history.push({ role: "assistant", content: reply });
    for (const line of canned) history.push({ role: "assistant", content: line });
  }
  if (!c.noEstimate) log.push(`  RESULT ${priced ? "priced" : "NEVER PRICED"} nudges=${nudges}`);
  return { id: c.id, t, log };
}

async function runVoice(client: Anthropic, cfg: Cfg, c: VoiceCase) {
  const t = newTally();
  const log: string[] = [];
  // A real call opens with the spoken greeting, and it comes back in the history.
  const messages: Anthropic.MessageParam[] = [{ role: "assistant", content: greeting(c.locale, { askLanguage: true }) }];
  for (let i = 0; i < c.turns.length; i++) {
    messages.push({ role: "user", content: c.turns[i] });
    const working = [...messages];
    let reply = "";
    let firstText = -1;
    let tool = false;
    let stopNote = "";
    const t0 = Date.now();
    for (let round = 0; round < 2; round++) {
      const before = Date.now() - t0;
      const { m, first } = await call(client, cfg, {
        max_tokens: cfg.vmax ?? 200,
        system: systemBlock(c.locale),
        messages: working,
        tools: CUSTOMER_TOOLS,
      }, t);
      if (first >= 0 && firstText < 0) firstText = before + first;
      reply += (reply ? " " : "") + textOf(m);
      if (m.stop_reason === "max_tokens") stopNote = " CUTOFF";
      if (m.stop_reason === "refusal") stopNote = " REFUSED";
      if (m.stop_reason !== "tool_use") break;
      const use = m.content.find((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
      if (!use) break;
      tool = true;
      // Pretend it was sent. No text leaves here.
      const uses = m.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
      if (uses.length > 1) log.push("  DOUBLE-TOOL (the live code would fail on this turn)");
      working.push({ role: "assistant", content: m.content }, { role: "user", content: uses.map((b) => ({ type: "tool_result" as const, tool_use_id: b.id, content: "Sent." })) });
    }
    t.first.push(firstText);
    log.push(`  V${i + 1} [${firstText}ms]${tool ? " +LINK" : ""}${stopNote} ${reply.replace(/\s+/g, " ").trim() || "(EMPTY)"}`);
    messages.push({ role: "assistant", content: reply.trim() || "..." });
  }
  return { id: c.id, t, log };
}

const median = (xs: number[]) => {
  const s = xs.filter((x) => x >= 0).sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : -1;
};
const p90 = (xs: number[]) => {
  const s = xs.filter((x) => x >= 0).sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * 0.9))] : -1;
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const given = createHash("sha256").update(url.searchParams.get("k") ?? "").digest("hex");
  if (process.env.VERCEL_ENV === "production" || given !== KEY_SHA256) return new Response("Not found", { status: 404 });
  if (!process.env.ANTHROPIC_API_KEY) return new Response("NO ANTHROPIC_API_KEY IN THIS ENVIRONMENT", { status: 503 });

  const cfg = CONFIGS[url.searchParams.get("m") ?? ""];
  const set = url.searchParams.get("set");
  if (!cfg) return new Response("ready", { status: 200 });
  const only = url.searchParams.get("case");
  const brief = url.searchParams.get("brief") === "1";
  const n = Math.min(4, Math.max(1, Number(url.searchParams.get("n")) || 1));
  const client = new Anthropic();

  let photo: string | null = null;
  if (set === "est") {
    const res = await fetch(new URL("/images/water-damage-before-real.jpg", url.origin));
    if (res.ok) photo = Buffer.from(await res.arrayBuffer()).toString("base64");
  }

  const base: (() => Promise<{ id: string; t: Tally; log: string[] }>)[] =
    set === "voice"
      ? VOICE_CASES.filter((c) => !only || c.id === only).map((c) => () => runVoice(client, cfg, c))
      : EST_CASES.filter((c) => !only || c.id === only).map((c) => () => runEst(client, cfg, c, photo));

  const jobs = base.flatMap((job) => Array.from({ length: n }, () => job));
  const done = await Promise.all(
    jobs.map((job) => job().catch((err: unknown) => ({ id: "ERROR", t: newTally(), log: [String(err).slice(0, 400)] }))),
  );
  const all = newTally();
  const out: string[] = [];
  for (const d of done) {
    out.push(`# ${d.id} calls=${d.t.calls} usd=${d.t.usd.toFixed(5)} nocache=${d.t.usdNoCache.toFixed(5)} in=${d.t.in} cw=${d.t.cw} cr=${d.t.cr} out=${d.t.out} stops=${[...new Set(d.t.stops)].join("/")}`, ...(brief ? d.log.filter((l) => /^ {2}(EST|RESULT|FORM)|CUTOFF|REFUSED|EMPTY|DOUBLE/.test(l)).map((l) => (l.startsWith("  FORM") ? l.slice(0, 40) : l.slice(0, 700))) : d.log));
    all.calls += d.t.calls; all.usd += d.t.usd; all.usdNoCache += d.t.usdNoCache; all.out += d.t.out;
    all.first.push(...d.t.first); all.total.push(...d.t.total);
  }
  out.push(`TOTAL ${cfg.name} ${set} photo=${photo ? "yes" : "no"} calls=${all.calls} usd=${all.usd.toFixed(5)} nocache=${all.usdNoCache.toFixed(5)} out=${all.out} firstword median=${median(all.first)}ms p90=${p90(all.first)}ms percall median=${median(all.total)}ms`);
  return new Response(out.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
