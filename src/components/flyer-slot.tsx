import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { FlyerView, type FlyerProps } from "@/components/flyer-view";
import { liveFlyers, type Flyer } from "@/lib/flyers";

function pick(flyers: Flyer[]): FlyerProps | null {
  if (flyers.length === 0) return null;
  const flyer = flyers[Math.floor(Math.random() * flyers.length)];
  return { id: flyer.id, advertiser: flyer.advertiser, alt: flyer.alt, width: flyer.width, height: flyer.height };
}

/**
 * A place for one flyer. `wide` places (inside the job list) show a banner on tablets and computers and a portrait
 * flyer on phones, or whichever of the two is booked; `portrait` places (beside an advert) show portrait flyers only.
 * With nothing booked, `fallback` shows instead. Each visit picks one of the booked flyers at random.
 */
export function FlyerSlot(props: { kind: "wide" | "portrait"; fallback: ReactNode; className?: string }) {
  return (
    <Suspense fallback={null}>
      <PickedFlyer {...props} />
    </Suspense>
  );
}

async function PickedFlyer({ kind, fallback, className = "" }: { kind: "wide" | "portrait"; fallback: ReactNode; className?: string }) {
  await connection();
  const [portraits, banners] = await Promise.all([liveFlyers("portrait"), kind === "wide" ? liveFlyers("banner") : []]);
  const portrait = pick(portraits);
  const banner = pick(banners);
  if (!portrait && !banner) return <>{fallback}</>;

  if (kind === "portrait") return portrait ? <FlyerView flyer={portrait} className={className} /> : <>{fallback}</>;

  return (
    <div className={className}>
      {banner ? <FlyerView flyer={banner} className={portrait ? "hidden md:block" : ""} /> : null}
      {portrait ? <FlyerView flyer={portrait} className={`mx-auto max-w-sm ${banner ? "md:hidden" : ""}`} /> : null}
    </div>
  );
}
