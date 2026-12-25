import { createHmac, timingSafeEqual } from "node:crypto";
import { db, isMissingTable } from "@/lib/crm/db";

/**
 * Limits on the public AI estimator (/api/chat). Every message is a paid model
 * call and the endpoint is open to anyone. The owner's rules (19 Dec 2026):
 *
 * - The first 5 estimates per visitor per day are free, no email asked.
 * - After 5, the visitor enters an email to keep going (saved as a lead; the
 *   email only unlocks the tool, marketing needs its own unticked box).
 * - A hard cap of 10 estimates per visitor per day, email or not, because a
 *   bot can type a fake address.
 *
 * Two backstops sit behind those, because a script can chat for ever without
 * ever finishing an estimate:
 * - CHAT_MESSAGE_LIMIT_PER_DAY messages per visitor per day (default 60);
 * - CHAT_GLOBAL_LIMIT_PER_DAY messages sitewide per day (default 1000), the
 *   ceiling on the daily bill if many addresses are used at once.
 *
 * "Visitor" is the IP address. It is never stored: buckets hold an HMAC of it
 * keyed with a server secret. Counts live in Supabase (migration 0060) so they
 * hold across every serverless instance, over a rolling 24 hours.
 *
 * Fails OPEN: if Supabase is not configured, the migration has not been run,
 * or the database errors, the message goes through and a warning is logged.
 * A broken limiter must not take the estimator, and the leads it brings, down.
 */

const DAY = 24 * 60 * 60;

export const FREE_ESTIMATES_PER_DAY = 5;
export const MAX_ESTIMATES_PER_DAY = 10;

function limitFromEnv(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

function secret(): string {
  return process.env.RATE_LIMIT_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "renovision-chat";
}

/**
 * Behind Vercel, x-forwarded-for is a comma-separated chain whose first entry
 * is the original client (Vercel overwrites the header, so a visitor cannot
 * prepend their own value).
 */
export function clientIpFrom(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0].trim();
    if (first) return first.slice(0, 60);
  }
  return request.headers.get("x-real-ip")?.trim().slice(0, 60) || null;
}

/** Stable, non-reversible id for the visitor behind a request. */
export function visitorId(request: Request): string {
  const ip = clientIpFrom(request) ?? "unknown";
  return createHmac("sha256", secret()).update(ip).digest("hex").slice(0, 32);
}

/** The token the browser gets back after giving an email. Bound to the visitor. */
export function unlockTokenFor(visitor: string): string {
  return createHmac("sha256", secret()).update(`unlock|${visitor}`).digest("base64url");
}

function isValidUnlockToken(visitor: string, token: unknown): boolean {
  if (typeof token !== "string" || token.length === 0 || token.length > 100) return false;
  const expected = Buffer.from(unlockTokenFor(visitor));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

function warn(error: { message: string; code?: string }) {
  console.warn(
    isMissingTable(error) || error.code === "PGRST202"
      ? "[chat-rate-limit] migration 0060 has not been run; limits are off"
      : "[chat-rate-limit] check failed; letting the request through:",
    error.message,
  );
}

/** Records one event if under `limit`. 0 = allowed; otherwise seconds to wait; null = unknown. */
async function hit(bucket: string, limit: number): Promise<number | null> {
  const client = db();
  if (!client) return null;
  const { data, error } = await client.rpc("chat_rate_limit_hit", {
    p_bucket: bucket,
    p_window_seconds: DAY,
    p_limit: limit,
  });
  if (error) {
    warn(error);
    return null;
  }
  return typeof data === "number" ? data : null;
}

async function count(bucket: string): Promise<number | null> {
  const client = db();
  if (!client) return null;
  const { data, error } = await client.rpc("chat_rate_count", {
    p_bucket: bucket,
    p_window_seconds: DAY,
  });
  if (error) {
    warn(error);
    return null;
  }
  return typeof data === "number" ? data : null;
}

export type EstimatorGate =
  | { status: "allowed" }
  | { status: "email_required" }
  | { status: "blocked"; retryAfterSeconds: number };

/** Run before every paid model call. Counts the message against the backstops. */
export async function checkEstimatorGate(request: Request, unlockToken: unknown): Promise<EstimatorGate> {
  try {
    const visitor = visitorId(request);

    const estimates = await count(`est:${visitor}`);
    if (estimates !== null && estimates >= MAX_ESTIMATES_PER_DAY) {
      return { status: "blocked", retryAfterSeconds: DAY };
    }
    if (
      estimates !== null &&
      estimates >= FREE_ESTIMATES_PER_DAY &&
      !isValidUnlockToken(visitor, unlockToken)
    ) {
      return { status: "email_required" };
    }

    const messages = await hit(`msg:${visitor}`, limitFromEnv("CHAT_MESSAGE_LIMIT_PER_DAY", 60));
    if (messages && messages > 0) return { status: "blocked", retryAfterSeconds: messages };

    const sitewide = await hit("global:day", limitFromEnv("CHAT_GLOBAL_LIMIT_PER_DAY", 1000));
    if (sitewide && sitewide > 0) return { status: "blocked", retryAfterSeconds: sitewide };
  } catch (err) {
    console.warn("[chat-rate-limit] check threw; letting the request through:", err);
  }
  return { status: "allowed" };
}

/** Called each time the estimator actually prices a scope. */
export async function recordEstimate(request: Request): Promise<void> {
  try {
    await hit(`est:${visitorId(request)}`, 1_000_000);
  } catch (err) {
    console.warn("[chat-rate-limit] could not record estimate:", err);
  }
}

/** More enquiries from one visitor in a day than any customer sends. Counts
 *  this one. The caller holds the lead as spam rather than refusing it. */
export async function tooManyLeads(request: Request): Promise<boolean> {
  try {
    const wait = await hit(`lead:${visitorId(request)}`, 10);
    return Boolean(wait && wait > 0);
  } catch {
    return false;
  }
}

/** Caps email unlocks so the form can't be used to flood the leads table. */
export async function allowUnlock(request: Request): Promise<boolean> {
  try {
    const wait = await hit(`unlock:${visitorId(request)}`, 5);
    return !(wait && wait > 0);
  } catch {
    return true;
  }
}

/**
 * May the condo kit be emailed? The form is public and mails whatever address
 * is typed, so without a cap it could be used to flood a stranger's inbox.
 * Five kits a day per visitor, two a day per address. The address is only ever
 * kept as an HMAC, like the visitor's IP. Over the limit the kit still opens on
 * screen; only the email is skipped. Fails open, like everything else here.
 */
export async function allowKitEmail(request: Request, email: string): Promise<boolean> {
  try {
    const visitorWait = await hit(`kit:${visitorId(request)}`, 5);
    if (visitorWait && visitorWait > 0) return false;
    const recipient = createHmac("sha256", secret())
      .update(`kit|${email.toLowerCase()}`)
      .digest("hex")
      .slice(0, 32);
    const recipientWait = await hit(`kitto:${recipient}`, 2);
    return !(recipientWait && recipientWait > 0);
  } catch {
    return true;
  }
}
