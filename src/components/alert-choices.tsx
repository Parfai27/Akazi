"use client";

import { startTransition, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { CheckIcon } from "@/components/icons";
import {
  ALERT_EXPERIENCE,
  ALERT_FREQUENCY,
  ALERT_KINDS,
  ALERT_PLACES,
  MAX_KINDS,
  kindsFromStudies,
  type AlertPrefs,
} from "@/lib/alert-prefs";
import type { JobFunction } from "@/lib/organize";

export const FIELD =
  "min-h-12 w-full rounded-xl border border-sage-300 bg-card px-4 text-base outline-none placeholder:text-sage-500 focus-visible:border-forest focus-visible:ring-3 focus-visible:ring-forest/25";

type Preview = { total: number; inRwanda: number; best: { id: string; title: string; company: string; location: string }[] };

/**
 * Sends a form without React clearing it afterwards. Left to itself, React resets a form once its action ends, so after
 * an error the ticked boxes and the chosen CV would be lost.
 */
export function sendKeepingAnswers(action: (data: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };
}

/** The answers behind the alerts, with the kinds of work filled in from the studies until the person changes them. */
export function useAlertChoices(startStudies: string, start: AlertPrefs) {
  const [studies, setStudies] = useState(startStudies);
  const [picked, setPicked] = useState<JobFunction[] | null>(start.kinds.length > 0 ? start.kinds : null);
  const [places, setPlaces] = useState(start.places);
  const [experience, setExperience] = useState(start.experience);
  const [frequency, setFrequency] = useState(start.frequency);
  const kinds = picked ?? kindsFromStudies(studies);
  return { studies, setStudies, kinds, guessed: picked === null, setPicked, places, setPlaces, experience, setExperience, frequency, setFrequency };
}

export type AlertChoices = ReturnType<typeof useAlertChoices>;

export function Step({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 border-t border-line pt-7 first:border-0 first:pt-0">
      <legend className="float-left mb-1 w-full text-lg font-extrabold tracking-tight">{title}</legend>
      {hint ? <p className="clear-both text-sm leading-6 text-muted">{hint}</p> : null}
      <div className="clear-both pt-3">{children}</div>
    </fieldset>
  );
}

function Option({
  type,
  name,
  value,
  checked,
  onChange,
  label,
  hint,
}: {
  type: "radio" | "checkbox";
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  hint: string;
}) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-sage-300 bg-card px-4 py-2.5 transition-colors hover:border-forest has-[:checked]:border-forest has-[:checked]:bg-mint-50 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-forest/25">
      <input type={type} name={name} value={value} checked={checked} onChange={onChange} className="size-5 shrink-0 accent-forest outline-none" />
      <span className="min-w-0">
        <span className="block text-sm leading-5 font-bold">{label}</span>
        <span className="block text-sm leading-5 text-muted">{hint}</span>
      </span>
    </label>
  );
}

export function WorkStep({ choices }: { choices: AlertChoices }) {
  const { studies, setStudies, kinds, guessed, setPicked } = choices;
  const [all, setAll] = useState(false);
  const shown = all ? ALERT_KINDS : ALERT_KINDS.filter((item, index) => kinds.includes(item.id) || index < 8);
  const full = kinds.length >= MAX_KINDS;

  function toggle(id: JobFunction) {
    setPicked(kinds.includes(id) ? kinds.filter((item) => item !== id) : [...kinds, id]);
  }

  return (
    <Step title="What work are you looking for?">
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">What you studied</span>
        <input
          name="studies"
          autoComplete="off"
          maxLength={200}
          value={studies}
          onChange={(event) => setStudies(event.target.value)}
          placeholder="For example, Civil Engineering"
          className={FIELD}
        />
      </label>
      <p id="kinds-label" className="mt-5 text-sm font-semibold">
        Kinds of work to send you
      </p>
      <p className="mt-0.5 text-sm leading-6 text-muted" aria-live="polite">
        {kinds.length === 0
          ? `Pick up to ${MAX_KINDS}. We choose for you once you add your studies.`
          : guessed
            ? "Chosen from your studies. Tap to change them."
            : `${kinds.length} of ${MAX_KINDS} picked.`}
      </p>
      <div role="group" aria-labelledby="kinds-label" className="mt-3 flex flex-wrap gap-2">
        {shown.map((item) => {
          const on = kinds.includes(item.id);
          return (
            <label
              key={item.id}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-forest/25 ${
                on
                  ? "cursor-pointer border-forest bg-forest text-card"
                  : full
                    ? "cursor-not-allowed border-line text-sage-500"
                    : "cursor-pointer border-sage-300 bg-card hover:border-forest"
              }`}
            >
              <input
                type="checkbox"
                name="kind"
                value={item.id}
                checked={on}
                disabled={!on && full}
                onChange={() => toggle(item.id)}
                className="sr-only"
              />
              {on ? <CheckIcon /> : null}
              {item.label}
            </label>
          );
        })}
        {all ? null : (
          <button
            type="button"
            onClick={() => setAll(true)}
            className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-forest underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-forest"
          >
            Show all kinds
          </button>
        )}
      </div>
    </Step>
  );
}

export function FitStep({ choices }: { choices: AlertChoices }) {
  const { places, setPlaces, experience, setExperience } = choices;
  return (
    <>
      <Step title="Where do you want to work?">
        <div className="grid gap-2.5 sm:grid-cols-2">
          {ALERT_PLACES.map((item) => (
            <Option
              key={item.id}
              type="checkbox"
              name="place"
              value={item.id}
              checked={places.includes(item.id)}
              onChange={() => setPlaces(places.includes(item.id) ? places.filter((id) => id !== item.id) : [...places, item.id])}
              label={item.label}
              hint={item.hint}
            />
          ))}
        </div>
      </Step>
      <Step title="How much experience do you have?">
        <div className="grid gap-2.5 sm:grid-cols-2">
          {ALERT_EXPERIENCE.map((item) => (
            <Option
              key={item.id || "any"}
              type="radio"
              name="experience"
              value={item.id}
              checked={experience === item.id}
              onChange={() => setExperience(item.id)}
              label={item.label}
              hint={item.hint}
            />
          ))}
        </div>
      </Step>
    </>
  );
}

export function FrequencyStep({ choices }: { choices: AlertChoices }) {
  return (
    <Step title="How often should we email you?">
      <div className="grid gap-2.5 sm:grid-cols-2">
        {ALERT_FREQUENCY.map((item) => (
          <Option
            key={item.id}
            type="radio"
            name="frequency"
            value={item.id}
            checked={choices.frequency === item.id}
            onChange={() => choices.setFrequency(item.id)}
            label={item.label}
            hint={item.hint}
          />
        ))}
      </div>
    </Step>
  );
}

/** Real openings the current answers would bring, so people see what they are signing up for. */
export function AlertPreview({ choices }: { choices: AlertChoices }) {
  const { studies, kinds, places, experience, frequency } = choices;
  const [preview, setPreview] = useState<Preview | null>(null);
  const ready = places.length > 0 && (kinds.length > 0 || studies.trim().length >= 3);
  const question = JSON.stringify({ studies: studies.trim(), prefs: { kinds, places, experience, frequency } });

  useEffect(() => {
    if (!ready) return;
    const stop = new AbortController();
    const timer = window.setTimeout(() => {
      fetch("/api/alerts/preview", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: question,
        signal: stop.signal,
      })
        .then((response) => (response.ok ? (response.json() as Promise<Preview>) : null))
        .then((found) => setPreview(found))
        .catch(() => undefined);
    }, 350);
    return () => {
      window.clearTimeout(timer);
      stop.abort();
    };
  }, [question, ready]);

  const shown = ready ? preview : null;
  return (
    <section aria-label="Your alerts right now" className="min-w-0 rounded-[1.75rem] border border-white/20 bg-[#0f3a30] p-6 text-white sm:p-7">
      <div aria-live="polite">
        {shown ? (
          <>
            <p className="text-5xl leading-none font-extrabold tracking-tight text-[#f5b942]">{shown.total}</p>
            <h2 className="mt-2 text-lg leading-7 font-extrabold">
              {shown.total === 1 ? "open role fits you today" : "open roles fit you today"}
            </h2>
            <p className="mt-1 text-sm leading-6 text-[#d6e8e0]">
              {shown.total === 0
                ? "Nothing right now. We email you when one opens, or you can widen your choices."
                : shown.inRwanda === shown.total
                  ? "All of them are in Rwanda."
                  : `${shown.inRwanda} in Rwanda, ${shown.total - shown.inRwanda} remote.`}
            </p>
          </>
        ) : (
          <>
            <h2 className="text-lg leading-7 font-extrabold">See what you would get</h2>
            <p className="mt-1 text-sm leading-6 text-[#d6e8e0]">
              Add what you studied, and real openings that fit you appear here.
            </p>
          </>
        )}
      </div>
      {shown && shown.best.length > 0 ? (
        <ul className="mt-5 grid grid-cols-1 gap-2.5">
          {shown.best.map((role) => (
            <li key={role.id} className="min-w-0 rounded-xl bg-white/10 px-4 py-3">
              <p className="line-clamp-2 text-sm leading-5 font-bold break-words">{role.title}</p>
              <p className="mt-1 truncate text-sm text-[#d6e8e0]">
                {role.company}
                {role.location ? `, ${role.location}` : ""}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
