import Link from "next/link";
import { Suspense } from "react";
import { PageHero } from "@/components/page-hero";
import { BellIcon } from "@/components/icons";
import { UnsubscribeForm } from "@/components/unsubscribe-form";
import { readUnsubscribeLink, UNSUBSCRIBE_REASONS } from "@/lib/unsubscribe";

type Search = { e?: string | string[]; t?: string | string[] };

export const metadata = {
  title: "Unsubscribe",
  robots: { index: false, follow: false },
};

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

async function Unsubscribe({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const who = first(search.e);
  const token = first(search.t);
  const email = readUnsubscribeLink(who, token);
  if (!email) {
    return (
      <p className="text-base leading-7">
        This unsubscribe link is not complete. Open the <span className="font-medium">Unsubscribe</span> link at the
        bottom of your latest Akazi email, or{" "}
        <Link href="/contact" className="text-forest underline underline-offset-2">
          contact us
        </Link>{" "}
        and we will stop the emails for you.
      </p>
    );
  }
  return <UnsubscribeForm email={email} who={who} token={token} reasons={UNSUBSCRIBE_REASONS} />;
}

export default function UnsubscribePage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <main className="akazi-terrain pb-16">
      <PageHero
        crumbs={[{ label: "Alerts", icon: <BellIcon />, href: "/alerts" }, { label: "Unsubscribe" }]}
        photo={{ src: "/people/hero-1.jpg", position: "center 8%" }}
        title="Unsubscribe from job alerts"
        lede="We'll stop emailing you about new roles. Telling us why helps us send better matches to others."
        compact
      />
      <div className="relative mx-auto -mt-12 w-full max-w-xl px-4 sm:px-6">
        <div className="akazi-reveal rounded-[1.75rem] border border-line bg-card p-5 sm:p-8">
          <Suspense fallback={<div className="min-h-40" />}>
            <Unsubscribe searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
