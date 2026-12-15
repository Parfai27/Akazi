import Image from "next/image";
import Link from "next/link";
import { ApplyIcon, CompanyHero, FeatureCard, MarkIcon, PeopleIcon, SourceIcon } from "@/components/company-page";
import { ExternalIcon } from "@/components/icons";
import { getPublicStats } from "@/lib/jobs";
import { PARTNERS } from "@/lib/partners";
import { CANONICAL_HOST, CANONICAL_ORIGIN, CONTACT_EMAIL, pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "About",
  description: "Akazi lists job openings in Rwanda from public employer career pages, for people looking for work in the country or remotely.",
  path: "/about",
});

const adds = [
  {
    title: "Alerts that match you",
    text: "Tell Akazi what you studied, or share your CV, and it emails you when a new opening fits. Every email has a link to unsubscribe.",
  },
  {
    title: "One listing per opening",
    text: "When the same role is posted in several places, Akazi shows it once, and it removes roles when their deadline passes or the employer takes them down.",
  },
  {
    title: "Deadlines up front",
    text: "Each listing shows when it closes, and the board puts the roles closing soonest where you will see them.",
  },
  {
    title: "Guides written for Rwanda",
    text: "Practical guides on public service applications, CVs, internships, interviews, remote work, and spotting fake adverts.",
  },
  {
    title: "Notes on employers",
    text: "Short profiles of employers that hire here: what they do, what they hire for, and how to apply.",
  },
  {
    title: "Work in Rwanda first",
    text: "The main board is for roles in Kigali and across the country. Remote roles with employers abroad have their own page, with what to check before you apply.",
  },
];

const SOVIRA_SERVICES = [
  "Websites and web apps",
  "Custom software",
  "AI assistants and automation",
  "Dashboards and data",
  "Online booking and sales platforms",
  "IT support for your team",
];

const steps = [
  {
    title: "Public pages are read",
    text: "Akazi checks company boards, NGOs, and public institutions, including the Rwanda civil-service portal, plus employers that publish roles a person in Rwanda can take.",
  },
  {
    title: "You compare them in one place",
    text: "Narrow the list to Kigali or the rest of the country, or open the remote page for work you can do from here. Each opening keeps a link back to the original posting.",
  },
  {
    title: "You apply with the employer",
    text: "Open the role, read the summary, then use Apply. That leaves Akazi and opens the employer. Akazi does not take the application.",
  },
];

export default async function AboutPage() {
  const stats = await getPublicStats();
  const figures = [
    { label: "Open roles", value: stats.openings },
    { label: "In Kigali", value: stats.kigali },
    { label: "Elsewhere in Rwanda", value: stats.country },
    { label: "Remote", value: stats.remote },
    { label: "Employers", value: stats.employers },
  ];

  return (
    <main className="akazi-terrain">
      <CompanyHero
        photo={{ src: "/people/hero-kigali-night.jpg", position: "center 95%" }}
        eyebrow="About"
        title="A job board for work in Rwanda."
        lede="Akazi collects openings that employers have already published, and puts them in one place. The name is the Kinyarwanda word for work."
      >
        <a
          href={CANONICAL_ORIGIN}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/15"
        >
          <span className="text-[#d6e8e0]">Official site</span>{" "}
          <span className="text-[#f5b942]">{CANONICAL_HOST}</span>
        </a>
      </CompanyHero>

      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <section aria-labelledby="mission-title">
          <h2 id="mission-title" className="akazi-wipe max-w-2xl text-3xl font-extrabold tracking-tight text-ink">
            One list, instead of dozens of career sites.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
            The site is for people who want a role in Kigali, elsewhere in Rwanda, or a remote job they can do from
            here. You can also ask for an email when a new opening matches what you studied or the CV you choose to
            share.
          </p>
        </section>

        <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {figures.map((item) => (
            <div key={item.label} className="akazi-reveal rounded-2xl border border-line bg-card px-4 py-5">
              <dt className="text-sm font-semibold text-muted">{item.label}</dt>
              <dd className="mt-2 text-3xl font-extrabold tracking-tight text-ink tabular-nums">
                {item.value.toLocaleString("en")}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm leading-6 text-muted">
          Counts are open listings on Akazi right now. A role drops off when its deadline has passed or it disappears
          from the source.
        </p>

        <section className="mt-14" aria-labelledby="values-title">
          <h2 id="values-title" className="akazi-wipe text-3xl font-extrabold tracking-tight text-ink">
            What Akazi is, and is not
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <FeatureCard icon={<MarkIcon />} title="What it is">
              <p>
                Akazi is a job board. It reads public career pages and job feeds, then lists the roles so you can
                browse them together.
              </p>
            </FeatureCard>
            <FeatureCard icon={<PeopleIcon />} title="Who it is for">
              <p>
                Use it if you are looking for work and you would rather not open dozens of career sites one by one.
                Employers do not post jobs by filling in a form here.
              </p>
              <p>
                If a company wants a role included, the practical route is to publish it on their own public careers
                page. The next read of that page can pick it up.
              </p>
            </FeatureCard>
            <FeatureCard icon={<SourceIcon />} title="Where listings come from">
              <p>
                Sources include company boards, NGOs, and public institutions. The short summary and the apply notes
                on a job page are written for Akazi; for the full advert, Akazi links to the employer&apos;s own
                posting instead of copying it.
              </p>
              <p>Always confirm the details on the employer&apos;s site before you apply.</p>
            </FeatureCard>
            <FeatureCard icon={<ApplyIcon />} title="How to apply">
              <p>
                Akazi is not an employer and not a recruitment agency. It does not take applications, charge a fee, or
                promise that a listing will still be open tomorrow.
              </p>
            </FeatureCard>
          </div>
        </section>

        <section className="mt-14" aria-labelledby="adds-title">
          <h2 id="adds-title" className="akazi-wipe text-3xl font-extrabold tracking-tight text-ink">
            What Akazi adds
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
            Finding work in Rwanda can mean checking dozens of career sites, WhatsApp groups and notice boards, and
            still missing deadlines. Gathering the openings is the start. These are the parts Akazi
            builds on top:
          </p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {adds.map((item) => (
              <li key={item.title} className="akazi-reveal rounded-2xl border border-line bg-card p-5">
                <h3 className="text-lg font-extrabold tracking-tight text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{item.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">
            Start with the{" "}
            <Link href="/guides" className="font-semibold text-forest underline underline-offset-2">
              guides
            </Link>{" "}
            or{" "}
            <Link href="/alerts" className="font-semibold text-forest underline underline-offset-2">
              set up an alert
            </Link>
            .
          </p>
        </section>

        <section className="mt-14" aria-labelledby="steps-title">
          <h2 id="steps-title" className="akazi-wipe text-3xl font-extrabold tracking-tight text-ink">
            How it works
          </h2>
          <ol className="mt-6 grid gap-4 lg:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="akazi-reveal rounded-2xl border border-line bg-card p-5">
                <span className="inline-flex size-9 items-center justify-center rounded-full bg-forest text-sm font-extrabold text-card">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-lg font-extrabold tracking-tight text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="builder-title"
          className="mt-14 overflow-hidden rounded-[1.75rem] bg-linear-to-br from-[#081a15] via-[#0d2b24] to-[#14463a] px-6 py-10 text-white sm:px-10"
        >
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-center">
            <div>
              <p className="flex items-center gap-3 text-sm font-semibold text-[#d6e8e0]">
                <Image src={PARTNERS["sovira-tech"].logo} alt="" width={36} height={36} unoptimized className="size-9 rounded-xl" />
                Built by Sovira Tech
              </p>
              <h2 id="builder-title" className="mt-4 max-w-xl text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
                The team behind Akazi can build <span className="text-[#f5b942]">yours</span>.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-[#d6e8e0]">
                Akazi was designed and built by Sovira Tech, a software company in Kigali. It is one of six products the
                team has launched, alongside Ishurio, a school management system for Rwandan schools, and Selz, an online
                grocery shop for Kigali. Sovira Tech works with businesses in Rwanda and abroad, from a first website to
                AI tools and IT support.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={PARTNERS["sovira-tech"].href}
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#f5b942] px-6 text-sm font-extrabold text-ink hover:bg-[#f0aa22]"
                >
                  Get a free quote
                  <ExternalIcon />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
                <a
                  href="https://sovira-tech.vercel.app/"
                  target="_blank"
                  rel="sponsored noopener noreferrer"
                  className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/25 px-6 text-sm font-semibold text-white hover:bg-white/10"
                >
                  See their work
                  <ExternalIcon />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </div>
              <p className="mt-3 text-sm text-[#d6e8e0]">A written quote with scope, timeline and cost within one working day, with no commitment.</p>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {SOVIRA_SERVICES.map((service) => (
                <li
                  key={service}
                  className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold"
                >
                  <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#f5b942]" />
                  {service}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-14 rounded-2xl bg-forest px-6 py-8 text-card sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-8">
          <div className="max-w-xl">
            <h2 className="text-2xl font-extrabold tracking-tight">Find your next role</h2>
            <p className="mt-2 text-sm leading-6 text-card/80">
              Browse what is open now on{" "}
              <a className="font-semibold text-card" href={CANONICAL_ORIGIN}>
                {CANONICAL_HOST}
              </a>
              , the official Akazi site. Questions, corrections, and takedown requests go to{" "}
              <a className="font-semibold text-card" href={`mailto:${CONTACT_EMAIL}`}>
                {CONTACT_EMAIL}
              </a>
              .
            </p>
          </div>
          <Link
            href="/"
            className="mt-5 inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-card px-5 text-sm font-semibold text-forest hover:bg-chip focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-card sm:mt-0"
          >
            Browse openings
          </Link>
        </section>
      </div>
    </main>
  );
}
