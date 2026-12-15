import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BriefcaseIcon } from "@/components/icons";
import { ProsePage } from "@/components/prose-page";
import { GUIDES, getGuide, reviewedLabel, type GuideBlock } from "@/lib/guides";
import { pageMeta } from "@/lib/site";

type Params = { slug: string };

export function generateStaticParams() {
  return GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) return { title: "Guide not found", robots: { index: false, follow: false } };
  return pageMeta({ title: guide.title, description: guide.summary, path: `/guides/${guide.slug}` });
}

function Block({ block }: { block: GuideBlock }) {
  if (block.kind === "h2") return <h2 className="pt-4 text-xl font-extrabold tracking-tight text-ink">{block.text}</h2>;
  if (block.kind === "ul")
    return (
      <ul className="list-disc space-y-2 pl-5 marker:text-forest">
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  if (block.kind === "ol")
    return (
      <ol className="list-decimal space-y-2 pl-5 marker:font-bold marker:text-forest">
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
    );
  if (block.kind === "tip")
    return (
      <p className="rounded-2xl border-l-4 border-[#f5b942] bg-[#fff6dd] px-4 py-3 text-ink">
        <span className="font-extrabold">Tip: </span>
        {block.text}
      </p>
    );
  return <p>{block.text}</p>;
}

export default async function GuidePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();
  const others = GUIDES.filter((item) => item.slug !== guide.slug).slice(0, 3);

  return (
    <ProsePage
      crumbs={[{ label: "Guides", href: "/guides", icon: <BriefcaseIcon /> }, { label: guide.title }]}
      title={guide.title}
      lede={guide.summary}
    >
      <p className="text-sm font-semibold text-forest">
        {guide.minutes} min read · Reviewed by the Akazi team on {reviewedLabel(guide.reviewed)}
      </p>
      {guide.body.map((block, index) => (
        <Block key={index} block={block} />
      ))}
      <aside className="mt-8 rounded-2xl border border-line bg-[#f4faf7] p-5">
        <h2 className="text-base font-extrabold text-ink">Useful on Akazi</h2>
        <ul className="mt-2 space-y-1.5">
          {guide.related.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="font-semibold text-forest underline underline-offset-2">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        {guide.sources?.length ? (
          <>
            <h2 className="mt-5 text-base font-extrabold text-ink">Sources</h2>
            <ul className="mt-2 space-y-1.5 text-sm">
              {guide.sources.map((source) => (
                <li key={source.href + source.label}>
                  <a href={source.href} target="_blank" rel="noopener noreferrer" className="text-forest underline underline-offset-2">
                    {source.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        <h2 className="mt-5 text-base font-extrabold text-ink">More guides</h2>
        <ul className="mt-2 space-y-1.5">
          {others.map((item) => (
            <li key={item.slug}>
              <Link href={`/guides/${item.slug}`} className="font-semibold text-forest underline underline-offset-2">
                {item.title}
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </ProsePage>
  );
}
