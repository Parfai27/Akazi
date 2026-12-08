import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { HeroStat, PageHero } from "@/components/page-hero";
import { BellIcon, BriefcaseIcon } from "@/components/icons";
import { JobCard } from "@/components/job-card";
import { FlyerSlot } from "@/components/flyer-slot";
import { PartnerCard } from "@/components/partner-card";
import { getInternships } from "@/lib/jobs";
import { SHELVES } from "@/lib/organize";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Internships in Rwanda",
  description:
    "Open internships, apprenticeships, trainee and graduate programmes in Rwanda, gathered from employers' own career pages.",
  path: "/internships",
});

const TIPS = [
  {
    title: "Apply early",
    body: "Internship and graduate programmes often close sooner than ordinary roles and take a whole group at once. Check the deadline on each listing and send your application well before it.",
  },
  {
    title: "Show what you can do",
    body: "With little work history, your studies, projects, volunteering and clubs are your experience. Put the ones closest to the role first, with one line on what you did and what came of it.",
  },
  {
    title: "Read the terms",
    body: "Programmes differ in length, pay and whether they can lead to a job. The employer's advert says which, so read it before you apply and ask if it is not clear.",
  },
];

export default function InternshipsPage() {
  // Rendered per visit, like the board: a prebuilt copy around the sponsored place made React rebuild the whole
  // page in the browser. The placeholder holds no data.
  return (
    <main className="akazi-terrain pb-16">
      <Suspense fallback={<div aria-hidden="true" className="h-[420px] bg-linear-to-b from-[#081a15] via-[#0d2b24] to-[#14463a]" />}>
        <InternshipsContent />
      </Suspense>
    </main>
  );
}

async function InternshipsContent() {
  await connection();
  const { cards, total, companies, shelves } = await getInternships();

  return (
    <>
      <PageHero
        crumbs={[{ label: "Internships", icon: <BriefcaseIcon /> }]}
        photo={{ src: "/people/work-education.jpg", position: "center 35%" }}
        title="Internships in Rwanda"
        lede="Internships, apprenticeships, trainee and graduate programmes for students and recent graduates, gathered from employers' own career pages and updated through the day."
        aside={
          <div className="grid grid-cols-2 gap-3">
            <HeroStat value={total} label={total === 1 ? "Open internship" : "Open internships"} />
            <HeroStat value={companies} label={companies === 1 ? "Employer" : "Employers"} tone="amber" />
          </div>
        }
      >
        {total > 0 ? (
          <dl className="flex flex-wrap gap-2 text-sm">
            {SHELVES.filter((shelf) => shelves[shelf.id] > 0).map((shelf) => (
              <div key={shelf.id} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5">
                <dt className="text-[#d6e8e0]">{shelf.label}</dt>
                <dd className="font-bold text-white tabular-nums">{shelves[shelf.id]}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </PageHero>

      <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6">
        <h2 className="akazi-wipe flex items-center gap-2 text-2xl font-extrabold tracking-tight">
          <BriefcaseIcon className="size-5 shrink-0 text-forest" />
          Open internships
        </h2>
        {cards.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-dashed border-line bg-card px-5 py-10 text-muted">
            No internships are open right now. New ones are added as employers post them, so check back or set up an alert.
          </p>
        ) : (
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => (
              <JobCard key={card.job.id} job={card.job} closes={card.closes} soon={card.soon} />
            ))}
          </ul>
        )}

        <FlyerSlot
          kind="wide"
          className="mt-10"
          fallback={
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              <PartnerCard id="ks-applications" />
              <PartnerCard id="sovira-tech" />
            </div>
          }
        />

        <section aria-labelledby="tips-heading" className="mt-14">
          <h2 id="tips-heading" className="akazi-wipe text-2xl font-extrabold tracking-tight">
            Before you apply
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-3">
            {TIPS.map((tip) => (
              <li key={tip.title} className="rounded-2xl border border-line bg-card px-5 py-5">
                <h3 className="text-base font-extrabold tracking-tight">{tip.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{tip.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <Link
          href="/alerts"
          className="mt-10 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#f5b942] px-6 text-sm font-extrabold text-ink hover:bg-[#f0aa22]"
        >
          <BellIcon />
          Get email alerts for new roles
        </Link>
      </div>
    </>
  );
}
