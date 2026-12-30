"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { extractText } from "unpdf";
import { db, sqlite } from "@/db";
import { subscribers } from "@/db/schema";
import { matchSubscriber } from "@/lib/alerts";
import { cleanPrefs, type AlertPrefs } from "@/lib/alert-prefs";
import { rememberCv, rememberSubscriber } from "@/lib/record-log";
import { studiedBy, studiedLabels } from "@/lib/study-fields";
import { findSubscriber, readUnsubscribeLink, savePreferences } from "@/lib/unsubscribe";

export type AlertState = {
  error?: string;
  ok?: boolean;
  sent?: number;
  failed?: boolean;
};

/** The choices from the sign-up or preferences form. */
function prefsFrom(formData: FormData): AlertPrefs {
  return cleanPrefs({
    places: formData.getAll("place"),
    experience: formData.get("experience"),
    frequency: formData.get("frequency"),
  });
}

export type PreferencesState = { error?: string; ok?: boolean };

/** Saves changes from the link in an alert email. Also turns alerts back on for someone who had stopped them. */
export async function updatePreferences(_prev: PreferencesState, formData: FormData): Promise<PreferencesState> {
  const email = readUnsubscribeLink(String(formData.get("e") ?? ""), String(formData.get("t") ?? ""));
  if (!email) return { error: "This link is not valid. Use the link in your latest Akazi email." };
  const studies = String(formData.get("studies") ?? "").trim().slice(0, 200);
  const prefs = prefsFrom(formData);
  if (formData.getAll("place").length === 0) return { error: "Choose where you want to work." };
  const person = await findSubscriber(email);
  if (studiedLabels(studiedBy({ studies, cvText: person?.cvText ?? "" })).length === 0) {
    return { error: "Add what you studied, for example Civil Engineering." };
  }
  if (!(await savePreferences(email, prefs, { studies, resume: true }))) {
    return { error: "We could not save that just now. Please try again in a moment." };
  }
  revalidatePath("/admin/alerts");
  return { ok: true };
}

function cvFileName(name: string, extension: string) {
  const cleaned = name.replace(/[/\\?%*:|"<>\r\n]/g, "").trim().slice(0, 80);
  const base = cleaned || "cv";
  return base.toLowerCase().endsWith(`.${extension}`) ? base : `${base}.${extension}`;
}

async function readCv(formData: FormData, pasted: string) {
  const file = formData.get("cvFile");
  if (!(file instanceof File) || file.size === 0) return { text: pasted };
  if (file.size > 2_000_000) return { text: pasted, error: "The CV file must be under 2 MB." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  if (name.endsWith(".txt") || file.type.startsWith("text/")) {
    return {
      text: `${pasted}\n${new TextDecoder().decode(bytes)}`.trim(),
      file: { name: cvFileName(file.name, "txt"), type: "text/plain", bytes },
    };
  }
  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    try {
      const extracted = (await extractText(bytes, { mergePages: true })) as { text?: string | string[] };
      const value = extracted.text;
      const pdfText = (Array.isArray(value) ? value.join("\n") : value ?? "").trim();
      if (pdfText.length < 20) {
        return { text: pasted, error: "That PDF had no readable text. Paste your CV instead." };
      }
      return {
        text: `${pasted}\n${pdfText}`.trim(),
        file: { name: cvFileName(file.name, "pdf"), type: "application/pdf", bytes },
      };
    } catch {
      return { text: pasted, error: "That PDF could not be read. Paste your CV instead." };
    }
  }
  return { text: pasted, error: "Upload a PDF or .txt file, or paste your CV." };
}

export async function subscribe(_prev: AlertState, formData: FormData): Promise<AlertState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const studies = String(formData.get("studies") ?? "").trim().slice(0, 200);
  const pasted = String(formData.get("cv") ?? "").trim();
  const consent = formData.get("consent") === "on";

  if (!name || name.length > 80) return { error: "Enter your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (!consent) return { error: "Tick the box to agree to email alerts." };

  const cv = await readCv(formData, pasted);
  if (cv.error) return { error: cv.error };
  const cvText = cv.text.trim().slice(0, 20000);
  const prefs = prefsFrom(formData);
  if (formData.getAll("place").length === 0) return { error: "Choose where you want to work." };
  if (studiedLabels(studiedBy({ studies, cvText })).length === 0) {
    return {
      error: cvText
        ? "We could not find what you studied in your CV. Add it above, for example Civil Engineering."
        : "Add what you studied, for example Civil Engineering.",
    };
  }
  const storedPrefs = JSON.stringify(prefs);

  const now = new Date().toISOString();
  const existing = db.select().from(subscribers).where(eq(subscribers.email, email)).get();
  let subscriberId = existing?.id;
  if (existing) {
    db.update(subscribers)
      // Signing up again after unsubscribing turns alerts back on.
      .set({ name, studies, cvText: cvText || existing.cvText, prefs: storedPrefs, consentAt: now, updatedAt: now, unsubscribedAt: null, unsubscribeReason: "" })
      .where(eq(subscribers.id, existing.id))
      .run();
  } else {
    const inserted = db
      .insert(subscribers)
      .values({ name, email, studies, cvText, prefs: storedPrefs, consentAt: now, createdAt: now, updatedAt: now })
      .run();
    subscriberId = Number(inserted.lastInsertRowid);
  }

  if (cv.file) {
    sqlite()
      .prepare("UPDATE subscribers SET cv_name = ?, cv_type = ?, cv_file = ? WHERE id = ?")
      .run(cv.file.name, cv.file.type, Buffer.from(cv.file.bytes), subscriberId);
  }
  const stored = db.select().from(subscribers).where(eq(subscribers.id, subscriberId!)).get();
  if (!stored || !(await rememberSubscriber(stored))) {
    return { error: "Your details could not be saved. Please try again." };
  }
  if (cv.file && !(await rememberCv(stored.email, cv.file))) {
    return { error: "Your CV could not be saved. Please try again." };
  }
  revalidatePath("/admin");
  revalidatePath("/admin/alerts");
  const result = await matchSubscriber(subscriberId!);
  return {
    ok: true,
    sent: result.sent,
    failed: result.failed,
  };
}
