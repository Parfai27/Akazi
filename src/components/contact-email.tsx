"use client";

import { useState } from "react";
import { MailIcon } from "@/components/company-page";
import { CheckIcon, ExternalIcon, LinkIcon } from "@/components/icons";

const action =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest";

/**
 * Opens a blank message to Akazi, ready for the visitor's own subject and text. Gmail on the web and a copy
 * button cover computers where no email app is set up, so the mailto link would do nothing.
 */
export function ContactEmailActions({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setFailed(false);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="mt-5 grid gap-2 sm:grid-cols-3">
      <a href={`mailto:${email}`} className={`${action} bg-forest text-card hover:bg-forest-deep`}>
        <MailIcon />
        Open email app
      </a>
      <a
        href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`${action} border border-line bg-card text-ink hover:border-forest hover:text-forest`}
      >
        Write in Gmail
        <ExternalIcon />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      <button type="button" onClick={copy} className={`${action} border border-line bg-card text-ink hover:border-forest hover:text-forest`}>
        {copied ? <CheckIcon /> : <LinkIcon />}
        <span aria-live="polite">{copied ? "Address copied" : "Copy address"}</span>
      </button>
      {failed ? (
        <p className="text-xs leading-5 text-clay-deep sm:col-span-3" role="status">
          Your browser blocked copying. Select the address above and copy it instead.
        </p>
      ) : null}
    </div>
  );
}
