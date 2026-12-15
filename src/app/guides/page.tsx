import Link from "next/link";
import { BriefcaseIcon } from "@/components/icons";
import { PageHero } from "@/components/page-hero";
import { GUIDES, reviewedLabel } from "@/lib/guides";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Job search guides for Rwanda",
  description:
    "Practical guides for finding work in Rwanda: public service applications, CVs, internships, interviews, remote work, and avoiding fake job adverts.",
  path: "/guides",
});

export default function GuidesPage() {
  return (
    <main className="akazi-terrain pb-16">
      <PageHero
        crumbs={[{ label: "Guides", icon: <BriefcaseIcon /> }]}
        photo={{ src: "/people/work-education.jpg", position: "center 35%" }}
        title="Guides for finding work in Rwanda"
        lede="Short, practical guides written by the Akazi team: how applications work here, what employers look for, and how to stay safe from fake adverts."
      />
      <div className="mx-auto w-full max-w-6xl px-4 pt-10 sm:px-6">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GUIDES.map((guide) => (
            <li key={guide.slug} className="akazi-lift akazi-reveal">
              <Link
                href={`/guides/${guide.slug}`}
                className="group flex h-full flex-col rounded-2xl border border-line bg-card p-5 hover:border-forest"
              >
                <h2 className="text-lg leading-snug font-extrabold tracking-tight text-ink group-hover:text-forest">
                  {guide.title}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-muted">{guide.summary}</p>
                <p className="mt-4 text-xs font-semibold text-forest">
                  {guide.minutes} min read · Reviewed {reviewedLabel(guide.reviewed)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
