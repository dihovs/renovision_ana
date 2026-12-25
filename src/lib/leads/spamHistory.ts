import { db } from "@/lib/crm/db";
import { isSpamSource } from "./spam";

const LOOKBACK_DAYS = 60;

function sameName(a: string, b: string): boolean {
  const tidy = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  return tidy(a) === tidy(b);
}

/**
 * Has this mailbox already sent something under a DIFFERENT name, or something
 * already held as spam? A customer who writes twice keeps their name and is
 * never caught by this.
 *
 * Fails open: a database problem answers "no" and the lead goes through.
 */
export async function isEmailReused(email: string, name: string): Promise<boolean> {
  const client = db();
  if (!client || !email) return false;
  try {
    const since = new Date(Date.now() - LOOKBACK_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await client
      .from("leads")
      .select("name, source")
      .eq("email", email)
      .gte("created_at", since)
      // The estimator's email step stores a stand-in name, not one they gave.
      .neq("source", "estimator-email-step")
      // Nor does the condo kit form ask for one (/api/kit).
      .not("source", "like", "condo-kit%")
      .limit(20);
    if (error) {
      console.warn("[lead-spam] history check failed; ignoring it:", error.message);
      return false;
    }
    return ((data ?? []) as { name: string; source: string | null }[]).some(
      (row) => isSpamSource(row.source) || !sameName(row.name, name),
    );
  } catch (err) {
    console.warn("[lead-spam] history check threw; ignoring it:", err);
    return false;
  }
}
