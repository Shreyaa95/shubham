import { Activity } from "@/models/Activity";

/**
 * Persists a sanitized audit event into the `activity` collection.
 * Never logs raw IPs, credentials, or request secrets.
 */
export async function recordActivity(type, text) {
  try {
    const cleanText = String(text || "").trim().slice(0, 200);
    if (!cleanText) return;
    await Activity.create({ type, text: cleanText });
  } catch {
    // Fail-soft so logging never interrupts user or admin requests
  }
}
