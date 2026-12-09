import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { FlyerView, type FlyerProps } from "@/components/flyer-view";
import { liveFlyers, type Flyer } from "@/lib/flyers";

/** At most this many partners share the small grid beside an advert; with more, each visit shows a fair rotation. */
const SIDEBAR_LIMIT = 4;

function props(flyer: Flyer): FlyerProps {
  return { id: flyer.id, advertiser: flyer.advertiser, alt: flyer.alt, width: flyer.width, height: flyer.height };
}

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

/**
 * One flyer for every advertiser, in a fresh order each visit so no partner always sits first. An advertiser with
 * several flyers of this format has one of them picked at random.
 */
function perAdvertiser(flyers: Flyer[]): FlyerProps[] {
  const groups = new Map<string, Flyer[]>();
  for (const flyer of flyers) {
    const key = flyer.advertiser.trim().toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), flyer]);
  }
  return shuffle([...groups.values()].map((group) => props(group[Math.floor(Math.random() * group.length)])));
}

type SlotProps = { fallback: ReactNode; className?: string };

function Deferred({ children }: { children: ReactNode }) {
  return <Suspense fallback={null}>{children}</Suspense>;
}

/**
 * The partners' row on the home page: every advertiser's portrait flyer at once. Four share a row on computers; on
 * phones they become a row you swipe, with the next flyer peeking in, so they don't stack down the page.
 */
export function PartnerShowcase(slot: SlotProps) {
  return (
    <Deferred>
      <Showcase {...slot} />
    </Deferred>
  );
}

async function Showcase({ fallback, className = "" }: SlotProps) {
  await connection();
  const flyers = perAdvertiser(await liveFlyers("portrait"));
  if (flyers.length === 0) return <>{fallback}</>;
  return (
    <section aria-labelledby="partners-heading" className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="partners-heading" className="text-xl font-extrabold tracking-tight">
          From our partners
        </h2>
        <span className="text-xs font-semibold text-muted">Sponsored</span>
      </div>
      <ul className="akazi-swipe -mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {flyers.map((flyer) => (
          <li key={flyer.id} className="w-[68%] shrink-0 snap-start sm:w-auto">
            <FlyerView flyer={flyer} sponsored={false} />
          </li>
        ))}
        {flyers.length < 4 ? (
          <li className={`w-[68%] shrink-0 snap-start sm:w-auto ${INVITE_SPAN[flyers.length]}`}>
            <Link
              href="/contact"
              className="flex h-full min-h-56 flex-col justify-end rounded-2xl border-2 border-dashed border-line bg-card/60 p-5 hover:border-forest"
            >
              <span className="text-lg font-extrabold tracking-tight text-ink">Your flyer here</span>
              <span className="mt-1 text-sm leading-6 text-muted">
                Reach people looking for work across Rwanda, on the home page and beside every advert.
              </span>
              <span className="mt-3 text-sm font-semibold text-forest">Advertise with Akazi</span>
            </Link>
          </li>
        ) : null}
      </ul>
    </section>
  );
}

/** With fewer than four partners, the invitation fills the rest of the row so it never looks half empty. */
const INVITE_SPAN: Record<number, string> = {
  1: "sm:col-span-2 lg:col-span-3",
  2: "lg:col-span-2",
  3: "sm:col-span-3 lg:col-span-1",
};

/**
 * The sponsored place inside a job list: every advertiser's banner at once, two to a row on wider screens. With no
 * banner booked, the partners' portrait flyers show as a swipeable row instead.
 */
export function FlyerSlot(slot: SlotProps) {
  return (
    <Deferred>
      <WideSlot {...slot} />
    </Deferred>
  );
}

async function WideSlot({ fallback, className = "" }: SlotProps) {
  await connection();
  const [banners, portraits] = await Promise.all([liveFlyers("banner"), liveFlyers("portrait")]);
  const wide = perAdvertiser(banners);
  if (wide.length > 0) {
    return (
      <div className={`grid gap-4 ${wide.length > 1 ? "md:grid-cols-2" : ""} ${className}`}>
        {wide.map((flyer) => (
          <FlyerView key={flyer.id} flyer={flyer} />
        ))}
      </div>
    );
  }
  const tall = perAdvertiser(portraits);
  if (tall.length === 0) return <>{fallback}</>;
  return (
    <ul className={`akazi-swipe flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 ${className}`}>
      {tall.map((flyer) => (
        <li key={flyer.id} className="w-[60%] max-w-64 shrink-0 snap-start">
          <FlyerView flyer={flyer} />
        </li>
      ))}
    </ul>
  );
}

/**
 * The sponsored block beside an advert: every advertiser's portrait flyer as small tiles, two to a row, in the space
 * one flyer used to take. Up to four show; with more partners, each visit shows a different four.
 */
export function SponsoredGrid(slot: SlotProps) {
  return (
    <Deferred>
      <SidebarGrid {...slot} />
    </Deferred>
  );
}

async function SidebarGrid({ fallback, className = "" }: SlotProps) {
  await connection();
  const flyers = perAdvertiser(await liveFlyers("portrait")).slice(0, SIDEBAR_LIMIT);
  if (flyers.length === 0) return <>{fallback}</>;
  return (
    <section aria-label="Sponsored" className={`rounded-2xl border border-line bg-card p-4 print:hidden ${className}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Sponsored</p>
      <ul className={`mt-3 grid gap-3 ${flyers.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
        {flyers.map((flyer) => (
          <li key={flyer.id}>
            <FlyerView flyer={flyer} sponsored={false} />
          </li>
        ))}
      </ul>
    </section>
  );
}
