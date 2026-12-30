import Link from "next/link";
import { Suspense } from "react";
import { AlertManageForm } from "@/components/alert-manage-form";
import { BellIcon } from "@/components/icons";
import { PageHero } from "@/components/page-hero";
import { readPrefs } from "@/lib/alert-prefs";
import { findSubscriber, readUnsubscribeLink } from "@/lib/unsubscribe";

type Search = { e?: string | string[]; t?: string | string[] };

export const metadata = {
  title: "Change your job alerts",
  robots: { index: false, follow: false },
};

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

async function Manage({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const who = first(search.e);
  const token = first(search.t);
  const email = readUnsubscribeLink(who, token);
  const person = email ? await findSubscriber(email) : undefined;
  if (!email || !person) {
    return (
      <p className="mx-auto max-w-xl rounded-[1.75rem] border border-line bg-card p-6 text-base leading-7 sm:p-8">
        {email ? "We could not find alerts for this email address. " : "This link is not complete. Open Change what you get at the bottom of your latest Akazi email. "}
        You can also{" "}
        <Link href="/alerts" className="font-semibold text-forest underline underline-offset-2">
          set up alerts again
        </Link>
        .
      </p>
    );
  }
  const prefs = readPrefs(person.prefs);
  const paused = Boolean(prefs.pausedUntil && new Date(prefs.pausedUntil) > new Date());
  return (
    <AlertManageForm
      email={email}
      who={who}
      token={token}
      studies={person.studies}
      prefs={prefs}
      stopped={Boolean(person.unsubscribedAt)}
      paused={paused}
    />
  );
}

export default function ManageAlertsPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <main className="akazi-terrain pb-16">
      <PageHero
        crumbs={[{ label: "Alerts", icon: <BellIcon />, href: "/alerts" }, { label: "Change" }]}
        title="Change your job alerts"
        lede="Change what you studied, where you want to work, your level and how often you hear from us."
        compact
      />
      <div className="relative mx-auto -mt-12 w-full max-w-6xl px-4 sm:px-6">
        <Suspense fallback={<div className="min-h-96 rounded-[1.75rem] border border-line bg-card" />}>
          <Manage searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
