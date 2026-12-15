import Link from "next/link";
import { HeroStat, PageHero } from "@/components/page-hero";
import { CompanyMark } from "@/components/company-mark";
import { BuildingIcon, PinIcon } from "@/components/icons";
import { hiringInRwanda, listCompanies, type CompanySummary } from "@/lib/jobs";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Companies hiring in Rwanda",
  description: "Employers with open roles on Akazi, with how many openings each one has and where.",
  path: "/companies",
});

export default async function CompaniesPage() {
  const all = await listCompanies();
  const companies = hiringInRwanda(all);
  const remoteOnly = all.filter((company) => company.local === 0);
  const openings = companies.reduce((sum, company) => sum + company.local, 0);

  return (
    <main className="akazi-terrain pb-16">
      <PageHero
        crumbs={[{ label: "Companies", icon: <BuildingIcon /> }]}
        photo={{ src: "/people/work-people.jpg", position: "center 40%" }}
        title="Companies hiring"
        lede={`${companies.length} employers have ${openings} open roles in Rwanda on Akazi right now. Open one to see all of its openings in one place.`}
        aside={
          <div className="grid grid-cols-2 gap-3">
            <HeroStat value={companies.length} label="Employers hiring" />
            <HeroStat value={openings} label="Open roles in Rwanda" tone="amber" />
          </div>
        }
      />
      <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6">
        {companies.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-card px-5 py-10 text-muted">No companies are listed yet.</p>
        ) : (
          <CompanyGrid companies={companies} count={(company) => company.local} />
        )}
        {remoteOnly.length > 0 ? (
          <section aria-labelledby="remote-heading" className="mt-14">
            <h2 id="remote-heading" className="akazi-wipe text-2xl font-extrabold tracking-tight">
              Hiring remotely only
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              These employers have no roles based in Rwanda right now, only remote ones open to people here. See the{" "}
              <Link href="/remote" className="font-semibold text-forest underline underline-offset-2">
                remote roles page
              </Link>{" "}
              for what to check before you apply.
            </p>
            <div className="mt-5">
              <CompanyGrid companies={remoteOnly} count={(company) => company.count} remote />
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}

function CompanyGrid({
  companies,
  count,
  remote = false,
}: {
  companies: CompanySummary[];
  count: (company: CompanySummary) => number;
  remote?: boolean;
}) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {companies.map((company) => {
        const open = count(company);
        return (
          <li key={company.slug} className="akazi-lift akazi-reveal">
            <Link
              href={`/companies/${company.slug}`}
              className="group flex h-full items-start gap-3 rounded-2xl border border-line bg-card p-4 hover:border-forest"
            >
              <CompanyMark name={company.name} website={company.website} />
              <span className="min-w-0 flex-1">
                <span className="block font-bold break-words text-ink group-hover:text-forest">{company.name}</span>
                <span className="mt-1 block text-sm font-semibold text-forest">
                  {open} {remote ? "remote " : ""}
                  {open === 1 ? "role" : "roles"}
                </span>
                {company.places.length > 0 ? (
                  <span className="mt-1 flex items-start gap-1 text-xs break-words text-muted">
                    <PinIcon className="mt-px size-3 shrink-0" />
                    {company.places.join(" · ")}
                  </span>
                ) : null}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
