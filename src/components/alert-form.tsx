"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { AlertPreview, FIELD, FitStep, FrequencyStep, Step, WorkStep, sendKeepingAnswers, useAlertChoices } from "@/components/alert-choices";
import { AlertCircleIcon, BellIcon, CheckIcon } from "@/components/icons";
import { subscribe, type AlertState } from "@/app/alerts/actions";
import { defaultPrefs } from "@/lib/alert-prefs";

const initial: AlertState = {};

export function AlertForm() {
  const [state, action, pending] = useActionState(subscribe, initial);
  const params = useSearchParams();
  // A job page can link here with the kind of work already filled in.
  const choices = useAlertChoices(params.get("studies")?.slice(0, 120) ?? "", { ...defaultPrefs(), places: ["rwanda"] });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cv, setCv] = useState("");
  const [consent, setConsent] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.error) errorRef.current?.focus();
    else if (state.ok) doneRef.current?.focus();
  }, [state]);

  if (state.ok) return <SignedUp ref={doneRef} state={state} email={email} weekly={choices.frequency === "weekly"} />;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <form action={action} onSubmit={sendKeepingAnswers(action)} className="grid gap-7 rounded-[1.75rem] border border-line bg-card p-5 sm:p-8">
        <WorkStep choices={choices} />
        <FitStep choices={choices} />
        <FrequencyStep choices={choices} />
        <Step title="Where should we send them?">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Name</span>
              <input name="name" required maxLength={80} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className={FIELD} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Email</span>
              <input
                name="email"
                type="email"
                inputMode="email"
                spellCheck={false}
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={FIELD}
              />
            </label>
          </div>
          <details className="group mt-5 rounded-xl border border-line px-4">
            <summary className="flex min-h-12 cursor-pointer items-center text-sm font-semibold text-forest">Add your CV (optional)</summary>
            <div className="grid gap-4 pb-4">
              <p className="text-sm leading-6 text-muted">
                We use it only if your studies and choices above do not say what work you want. Only Akazi staff can see it.
              </p>
              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold">Upload a PDF or text file, up to 2 MB</span>
                <input
                  name="cvFile"
                  type="file"
                  accept=".pdf,.txt,application/pdf,text/plain"
                  className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded-xl file:border-0 file:bg-chip file:px-4 file:text-sm file:font-semibold file:text-ink"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1.5 block font-semibold">Or paste it</span>
                <textarea
                  name="cv"
                  rows={4}
                  value={cv}
                  onChange={(event) => setCv(event.target.value)}
                  className={`${FIELD} py-3 leading-6`}
                />
              </label>
            </div>
          </details>
        </Step>
        <div className="grid gap-4 border-t border-line pt-7">
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-6">
            <input
              name="consent"
              type="checkbox"
              required
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-forest"
            />
            <span>Email me roles that fit these choices. I can change or stop this from any email.</span>
          </label>
          <div aria-live="polite">
            {state.error ? (
              <p ref={errorRef} tabIndex={-1} className="flex items-start gap-2 text-sm text-clay-deep outline-none">
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
                {state.error}
              </p>
            ) : null}
          </div>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full bg-[#f5b942] px-6 text-base font-extrabold text-ink transition-colors hover:bg-[#f0aa22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:opacity-60 sm:justify-self-start"
          >
            <BellIcon />
            {pending ? "Setting up your alerts…" : "Start my alerts"}
          </button>
        </div>
      </form>
      <div className="lg:sticky lg:top-24">
        <AlertPreview choices={choices} />
      </div>
    </div>
  );
}

function SignedUp({ ref, state, email, weekly }: { ref: React.Ref<HTMLDivElement>; state: AlertState; email: string; weekly: boolean }) {
  const matched = state.matched ?? 0;
  const sent = matched > 0 && (state.sent ?? 0) > 0;
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="status"
      className="mx-auto max-w-xl rounded-[1.75rem] border border-line bg-card p-6 outline-none sm:p-8"
    >
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-forest text-card">
        <CheckIcon className="size-6" />
      </span>
      <h2 className="mt-4 text-2xl font-extrabold tracking-tight">Your alerts are on</h2>
      <p className="mt-2 text-base leading-7">
        {sent
          ? `We sent ${matched === 1 ? "the role that fits" : `the best of ${matched} roles that fit`} you today to `
          : matched > 0
            ? `We found ${matched} ${matched === 1 ? "role" : "roles"} for you, but the first email did not go out. We will try again soon at `
            : "Nothing fits you today. We will email you when a role does, at "}
        <span className="font-semibold break-all">{email}</span>.
      </p>
      <ul className="mt-5 grid gap-2 text-sm leading-6 text-muted">
        <li>{weekly ? "After that, you get one email a week." : "After that, you get at most one email a day."}</li>
        <li>If you cannot find it, look in Spam or Promotions and move it to your inbox.</li>
        <li>Every email has links to change what you get or stop.</li>
      </ul>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-12 items-center rounded-full bg-forest px-6 text-sm font-extrabold text-card hover:bg-forest-deep"
      >
        See all openings
      </Link>
    </div>
  );
}
