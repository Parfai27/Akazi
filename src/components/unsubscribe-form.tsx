"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { leaveAlerts, type LeaveState } from "@/app/alerts/unsubscribe/actions";
import { AlertCircleIcon, CheckIcon } from "@/components/icons";

const initial: LeaveState = {};

export function UnsubscribeForm({
  email,
  who,
  token,
  reasons,
}: {
  email: string;
  who: string;
  token: string;
  reasons: readonly string[];
}) {
  const [state, action, pending] = useActionState(leaveAlerts, initial);
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.error) errorRef.current?.focus();
    else if (state.ok) doneRef.current?.focus();
  }, [state]);

  if (state.ok) {
    return (
      <div ref={doneRef} tabIndex={-1} role="status" className="grid gap-4 outline-none">
        <p className="flex items-start gap-3 text-base leading-7">
          <CheckIcon className="mt-1 size-5 shrink-0 text-forest" />
          <span>
            You are unsubscribed. Akazi will not email <span className="font-medium break-all">{email}</span> about new
            roles again.
          </span>
        </p>
        <p className="text-sm leading-6 text-muted">
          Changed your mind?{" "}
          <Link href="/alerts" className="text-forest underline underline-offset-2">
            Sign up for alerts again
          </Link>{" "}
          whenever you like.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="e" value={who} />
      <input type="hidden" name="t" value={token} />
      <p className="text-base leading-7">
        Stop job alerts to <span className="font-medium break-all">{email}</span>?
      </p>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm text-muted">Why are you unsubscribing? (optional)</legend>
        {reasons.map((option) => (
          <label
            key={option}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-line bg-card px-3 py-2 text-sm leading-6 has-[:checked]:border-forest has-[:checked]:bg-chip"
          >
            <input
              type="radio"
              name="reason"
              value={option}
              checked={reason === option}
              onChange={() => setReason(option)}
              className="size-4 shrink-0 accent-forest"
            />
            {option}
          </label>
        ))}
      </fieldset>
      <label className="block text-sm">
        <span className="mb-1 block text-muted">Or tell us in your own words (optional)</span>
        <textarea
          name="detail"
          rows={3}
          maxLength={400}
          value={detail}
          onChange={(event) => setDetail(event.target.value)}
          placeholder="Anything that would make these emails better…"
          className="w-full rounded-xl border border-line bg-card px-3 py-2 text-base leading-6 outline-none focus-visible:border-forest focus-visible:ring-3 focus-visible:ring-forest/25"
        />
      </label>
      <div aria-live="polite">
        {state.error ? (
          <p ref={errorRef} tabIndex={-1} className="flex items-start gap-2 text-sm text-clay-deep outline-none">
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
            {state.error}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-forest px-4 text-sm font-medium text-card hover:bg-forest-deep disabled:opacity-60"
        >
          {pending ? "Unsubscribing…" : "Unsubscribe"}
        </button>
        <Link href="/" className="inline-flex min-h-11 items-center px-2 text-sm text-muted hover:text-ink">
          Keep my alerts
        </Link>
      </div>
    </form>
  );
}
