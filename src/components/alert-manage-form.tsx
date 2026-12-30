"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { updatePreferences, type PreferencesState } from "@/app/alerts/actions";
import { AlertPreview, FitStep, FrequencyStep, WorkStep, sendKeepingAnswers, useAlertChoices } from "@/components/alert-choices";
import { AlertCircleIcon, CheckIcon } from "@/components/icons";
import type { AlertPrefs } from "@/lib/alert-prefs";

const initial: PreferencesState = {};

export function AlertManageForm({
  email,
  who,
  token,
  studies,
  prefs,
  stopped,
  paused,
}: {
  email: string;
  who: string;
  token: string;
  studies: string;
  prefs: AlertPrefs;
  stopped: boolean;
  paused: boolean;
}) {
  const [state, action, pending] = useActionState(updatePreferences, initial);
  const choices = useAlertChoices(studies, prefs);
  const noteRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.ok || state.error) noteRef.current?.focus();
  }, [state]);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <form action={action} onSubmit={sendKeepingAnswers(action)} className="grid gap-7 rounded-[1.75rem] border border-line bg-card p-5 sm:p-8">
        <input type="hidden" name="e" value={who} />
        <input type="hidden" name="t" value={token} />
        <p className="text-base leading-7">
          Alerts for <span className="font-semibold break-all">{email}</span>
          {stopped ? " are off. Saving turns them back on." : paused ? " are paused. Saving starts them again." : "."}
        </p>
        <WorkStep choices={choices} />
        <FitStep choices={choices} />
        <FrequencyStep choices={choices} />
        <div className="grid gap-4 border-t border-line pt-7">
          <div aria-live="polite">
            {state.error || state.ok ? (
              <p
                ref={noteRef}
                tabIndex={-1}
                className={`flex items-start gap-2 text-sm leading-6 outline-none ${state.error ? "text-clay-deep" : "font-semibold text-forest"}`}
              >
                {state.error ? <AlertCircleIcon className="mt-1 size-4 shrink-0" /> : <CheckIcon className="mt-1 size-4 shrink-0" />}
                {state.error ?? "Saved. Your next email will follow these choices."}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              type="submit"
              disabled={pending}
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#f5b942] px-6 text-base font-extrabold text-ink transition-colors hover:bg-[#f0aa22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:opacity-60"
            >
              {pending ? "Saving…" : stopped ? "Turn my alerts back on" : "Save my choices"}
            </button>
            {stopped ? null : (
              <Link
                href={`/alerts/unsubscribe?e=${encodeURIComponent(who)}&t=${encodeURIComponent(token)}`}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink"
              >
                Unsubscribe
              </Link>
            )}
          </div>
        </div>
      </form>
      <div className="lg:sticky lg:top-24">
        <AlertPreview choices={choices} />
      </div>
    </div>
  );
}
