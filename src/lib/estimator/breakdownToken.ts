import { createHmac, timingSafeEqual } from "node:crypto";
import type { RiskAssessment } from "./risk";
import type { ScopeLine } from "./types";

/**
 * A signed copy of one estimate, handed to the browser with the price range and
 * handed back with the customer's email (see /api/leads).
 *
 * It exists so the breakdown email can only ever say what this server priced.
 * Without it the route would be mailing whatever a request body contained, from
 * our domain, to any address: a gift to a phisher. The token carries codes and
 * quantities, never a price; every amount is worked out again when it is read.
 *
 * Fails CLOSED, unlike the estimator's limiter: this repo is public, so with no
 * server secret there is no token, and without a token the offer isn't shown.
 */

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_TOKEN_LENGTH = 12_000;
const MAX_SUMMARY_LENGTH = 600;

export type SignedEstimate = {
  scope: ScopeLine[];
  risk: RiskAssessment;
  scopeSummary: string;
};

function secret(): string | null {
  return process.env.RATE_LIMIT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || null;
}

function sign(body: string, key: string): string {
  return createHmac("sha256", key).update(`breakdown|${body}`).digest("base64url");
}

export function createBreakdownToken(estimate: SignedEstimate, now = Date.now()): string | null {
  const key = secret();
  if (!key || estimate.scope.length === 0) return null;
  const body = Buffer.from(
    JSON.stringify({
      ...estimate,
      scopeSummary: estimate.scopeSummary.slice(0, MAX_SUMMARY_LENGTH),
      issuedAt: now,
    }),
  ).toString("base64url");
  return `${body}.${sign(body, key)}`;
}

/** The estimate, or null for anything we didn't sign or signed too long ago. */
export function readBreakdownToken(token: unknown, now = Date.now()): SignedEstimate | null {
  const key = secret();
  if (!key || typeof token !== "string" || token.length > MAX_TOKEN_LENGTH) return null;

  const [body, signature, ...rest] = token.split(".");
  if (!body || !signature || rest.length > 0) return null;
  const expected = Buffer.from(sign(body, key));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  // Signed by us, so the shape is the one written above.
  const { issuedAt, ...estimate } = JSON.parse(
    Buffer.from(body, "base64url").toString("utf8"),
  ) as SignedEstimate & { issuedAt: number };
  return now - issuedAt > MAX_AGE_MS ? null : estimate;
}
