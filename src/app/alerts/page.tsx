import { PageHero } from "@/components/page-hero";
import { Suspense } from "react";
import { AlertForm } from "@/components/alert-form";
import { BellIcon } from "@/components/icons";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Email alerts",
  description: "Get job alerts in Rwanda that fit what you studied, at most one email a day, with a preview of real openings before you sign up.",
  path: "/alerts",
});

const PROMISES = [
  {
    title: "Only work that fits",
    body: "Each role must match the kind of work, place and level you choose. If you studied civil engineering, you will not get software jobs.",
  },
  {
    title: "One email a day at most",
    body: "All your matches come together, or once a week if you prefer. On days with no match, you hear nothing.",
  },
  {
    title: "Easy to change or stop",
    body: "Every email has a link to change what you get, pause or unsubscribe. You do not need a password, and we never sell your details.",
  },
];

export default function AlertsPage() {
  return (
    <main className="akazi-terrain pb-16">
      <PageHero
        crumbs={[{ label: "Alerts", icon: <BellIcon /> }]}
        photo={{ src: "/people/hero-1.jpg", position: "center 8%" }}
        title="Job alerts that fit you"
        lede="Tell us what you want once. We check employers across Rwanda through the day and email you only the roles that fit."
        compact
      />
      <div className="relative mx-auto -mt-12 w-full max-w-6xl px-4 sm:px-6">
        <Suspense fallback={<div className="min-h-[60rem] rounded-[1.75rem] border border-line bg-card" />}>
          <AlertForm />
        </Suspense>
        <section aria-labelledby="promise-heading" className="mt-14">
          <h2 id="promise-heading" className="text-2xl font-extrabold tracking-tight">
            What you can expect
          </h2>
          <ul className="mt-5 grid gap-6 md:grid-cols-3">
            {PROMISES.map((item) => (
              <li key={item.title} className="border-t-2 border-forest pt-4">
                <h3 className="text-base font-extrabold tracking-tight">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{item.body}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
