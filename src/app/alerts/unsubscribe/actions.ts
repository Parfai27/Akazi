"use server";

import { revalidatePath } from "next/cache";
import { readUnsubscribeLink, unsubscribe, UNSUBSCRIBE_REASONS } from "@/lib/unsubscribe";

export type LeaveState = { ok?: boolean; error?: string };

/** The picked reason and anything typed, as one line for staff. Empty when the person gave neither. */
function reasonFrom(formData: FormData) {
  const picked = String(formData.get("reason") ?? "");
  const known = (UNSUBSCRIBE_REASONS as readonly string[]).includes(picked) ? picked : "";
  const typed = String(formData.get("detail") ?? "").replace(/\s+/g, " ").trim().slice(0, 400);
  if (known && typed) return `${known}: ${typed}`;
  return known || typed;
}

export async function leaveAlerts(_prev: LeaveState, formData: FormData): Promise<LeaveState> {
  const email = readUnsubscribeLink(String(formData.get("e") ?? ""), String(formData.get("t") ?? ""));
  if (!email) return { error: "This unsubscribe link is not valid. Use the link in your latest Akazi email." };
  if (!(await unsubscribe(email, reasonFrom(formData)))) {
    return { error: "We could not save that just now. Please try again in a moment." };
  }
  revalidatePath("/admin/alerts");
  return { ok: true };
}
