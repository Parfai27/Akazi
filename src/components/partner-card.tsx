import Image from "next/image";
import { ExternalIcon } from "@/components/icons";
import { PARTNERS, type Partner } from "@/lib/partners";

/** A sponsored card for one of Akazi's advertisers. Clearly labelled, and kept out of print. */
export function PartnerCard({ id, className = "" }: { id: Partner["id"]; className?: string }) {
  const partner = PARTNERS[id];
  return (
    <aside
      aria-label={`Sponsored: ${partner.name}`}
      className={`flex min-w-0 flex-col rounded-2xl border border-line bg-card p-5 print:hidden ${className}`}
    >
      <div className="flex items-center gap-3">
        <Image src={partner.logo} alt="" width={40} height={40} unoptimized className="size-10 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-extrabold text-ink">{partner.name}</p>
          <p className="truncate text-xs text-muted">{partner.tagline}</p>
        </div>
        <span className="shrink-0 rounded-full bg-wash px-2 py-0.5 text-[11px] font-semibold text-muted">Sponsored</span>
      </div>
      <p className="mt-4 text-lg leading-snug font-extrabold tracking-tight text-ink">{partner.headline}</p>
      <p className="mt-2 flex-1 text-sm leading-6 text-muted">{partner.body}</p>
      <a
        href={partner.href}
        target="_blank"
        rel="sponsored noopener noreferrer"
        className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-lg bg-ink px-4 text-sm font-semibold text-card hover:bg-forest-deep"
      >
        {partner.cta}
        <ExternalIcon />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    </aside>
  );
}
