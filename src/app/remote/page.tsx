import Link from "next/link";
import { CompanyMark } from "@/components/company-mark";
import { BellIcon, BriefcaseIcon } from "@/components/icons";
import { JobCard } from "@/components/job-card";
import { HeroStat, PageHero } from "@/components/page-hero";
import { boardPath, firstPageFilters, getRemoteRoles } from "@/lib/jobs";
import { functionLabel } from "@/lib/organize";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Remote jobs you can do from Rwanda",
  description:
    "Remote roles open to people living in Rwanda, from employers who hire across Africa or anywhere, with what to check before you apply.",
  path: "/remote",
});

/** How many roles the page lists before sending people to the full, filterable list. */
const SHOWN = 30;

const CHECKS = [
  {
    title: "Who can apply",
    body: "“Remote” does not always mean anywhere. Read the location line: some roles are open worldwide, others only to people in certain regions or time zones, or to people with the right to work in one country. Akazi lists remote roles whose location is open worldwide or includes Africa, but the employer's advert has the last word.",
  },
  {
    title: "Working hours",
    body: "Rwanda is on Central Africa Time, two hours ahead of UTC all year. A team in Europe overlaps most of your day; a team in the Americas may need you in the evening. Check whether the role asks for set hours before you apply.",
  },
  {
    title: "Employee or contractor",
    body: "Many companies abroad hire people in Rwanda as contractors rather than employees, through their own contract or an employer-of-record service. That changes who pays tax and social security, and whether you get paid leave. Ask which it is if the advert does not say.",
  },
  {
    title: "Getting paid",
    body: "Find out the currency and how money reaches you: a bank transfer, or a payment service. Check that your bank or the service works for Rwanda before you sign, and what it charges to receive money and convert it.",
  },
  {
    title: "Tax at home",
    body: "Income from abroad can still need declaring in Rwanda. The Rwanda Revenue Authority, or an accountant, can tell you what applies to you before your first payment.",
  },
  {
    title: "Your setup",
    body: "Interviews and work happen on video calls. A steady connection, a backup such as mobile data, and power that lasts through a cut matter as much as your CV, so sort them out before the first interview.",
  },
];

export default async function RemotePage() {
  const { cards, total, employers, functions } = await getRemoteRoles();
  const all = boardPath({ ...firstPageFilters(), shelf: "remote" });

  return (
    <main className="akazi-terrain pb-16">
      <PageHero
        crumbs={[{ label: "Remote", icon: <BriefcaseIcon /> }]}
        photo={{ src: "/people/work-engineering.jpg", position: "center 40%" }}
        title="Remote jobs you can do from Rwanda"
        lede="Roles from companies that hire people across Africa or anywhere in the world. They are kept apart from the main board, which is for work in Rwanda."
        aside={
          <div className="grid grid-cols-2 gap-3">
            <HeroStat value={total} label={total === 1 ? "Remote role" : "Remote roles"} />
            <HeroStat value={employers.length} label={employers.length === 1 ? "Employer" : "Employers"} tone="amber" />
          </div>
        }
      >
        {functions.length > 0 ? (
          <ul className="flex flex-wrap gap-2 text-sm">
            {functions.slice(0, 8).map((item) => (
              <li key={item.id}>
                <Link
                  href={boardPath({ ...firstPageFilters(), shelf: "remote", fn: item.id })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 hover:bg-white/20"
                >
                  <span className="text-[#d6e8e0]">{functionLabel(item.id)}</span>
                  <span className="font-bold text-[#f5b942] tabular-nums">{item.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </PageHero>

      <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6">
        <section aria-labelledby="checks-heading">
          <h2 id="checks-heading" className="akazi-wipe text-2xl font-extrabold tracking-tight">
            Before you apply for a remote role
          </h2>
          <p className="mt-3 max-w-3xl text-base leading-7 text-muted">
            Working for a company abroad from Rwanda can pay well and open doors, but it works differently from a job in
            Kigali. Six things to check first:
          </p>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CHECKS.map((check) => (
              <li key={check.title} className="rounded-2xl border border-line bg-card px-5 py-5">
                <h3 className="text-base font-extrabold tracking-tight">{check.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{check.body}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">
            More in the guide{" "}
            <Link href="/guides/remote-work-from-rwanda" className="font-semibold text-forest underline underline-offset-2">
              Working remotely for a company abroad
            </Link>
            .
          </p>
        </section>

        <section aria-labelledby="roles-heading" className="mt-14">
          <h2 id="roles-heading" className="akazi-wipe flex items-center gap-2 text-2xl font-extrabold tracking-tight">
            <BriefcaseIcon className="size-5 shrink-0 text-forest" />
            Newest remote roles
          </h2>
          {cards.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-dashed border-line bg-card px-5 py-10 text-muted">
              No remote roles are open right now. New ones are added as employers post them.
            </p>
          ) : (
            <>
              <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {cards.slice(0, SHOWN).map((card) => (
                  <JobCard key={card.job.id} job={card.job} closes={card.closes} soon={card.soon} />
                ))}
              </ul>
              {total > SHOWN ? (
                <Link
                  href={all}
                  className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full border border-forest px-6 text-sm font-extrabold text-forest hover:bg-forest hover:text-card"
                >
                  See all {total} remote roles, with search and filters
                </Link>
              ) : null}
            </>
          )}
        </section>

        {employers.length > 0 ? (
          <section aria-labelledby="employers-heading" className="mt-14">
            <h2 id="employers-heading" className="akazi-wipe text-2xl font-extrabold tracking-tight">
              Who is hiring remotely
            </h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {employers.map((employer) => (
                <li key={employer.slug}>
                  <Link
                    href={`/companies/${employer.slug}`}
                    className="group flex h-full items-center gap-3 rounded-2xl border border-line bg-card p-4 hover:border-forest"
                  >
                    <CompanyMark name={employer.name} website={employer.website} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold break-words text-ink group-hover:text-forest">{employer.name}</span>
                      <span className="mt-1 block text-sm font-semibold text-forest">
                        {employer.count} remote {employer.count === 1 ? "role" : "roles"}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <Link
          href="/alerts"
          className="mt-10 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#f5b942] px-6 text-sm font-extrabold text-ink hover:bg-[#f0aa22]"
        >
          <BellIcon />
          Get email alerts for roles that match you
        </Link>
      </div>
    </main>
  );
}
