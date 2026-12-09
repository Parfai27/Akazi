import { redirect } from "next/navigation";
import { connection } from "next/server";
import { deleteFlyer, toggleFlyer } from "@/app/admin/actions";
import { ArrowUpRightIcon, EyeIcon, ImageIcon, SparkIcon, TrashIcon } from "@/components/console/icons";
import {
  buttonPrimary,
  buttonQuiet,
  Card,
  CardHeader,
  DataTable,
  EmptyState,
  field,
  Kpi,
  PageHeader,
  StatusPill,
  td,
  th,
  tr,
} from "@/components/console/ui";
import { isAdmin } from "@/lib/admin-auth";
import { FLYER_FORMATS, flyerStatus, flyerTotals, kigaliDay, listFlyers, type FlyerStatus } from "@/lib/flyers";

export const metadata = {
  title: "Flyers",
  robots: { index: false, follow: false },
};

const STATUS: Record<FlyerStatus, { tone: "green" | "blue" | "gray" | "amber"; label: string }> = {
  live: { tone: "green", label: "Live" },
  scheduled: { tone: "blue", label: "Scheduled" },
  ended: { tone: "gray", label: "Ended" },
  paused: { tone: "amber", label: "Paused" },
};

function day(iso: string) {
  if (!iso) return "No end";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

function rate(clicks: number, views: number) {
  return views > 0 ? `${((clicks / views) * 100).toFixed(1)}%` : "–";
}

type Search = { saved?: string; deleted?: string; error?: string };

export default async function FlyersPage({ searchParams }: { searchParams: Promise<Search> }) {
  await connection();
  if (!(await isAdmin())) redirect("/admin");
  const [{ saved, deleted, error }, { flyers, ok }, { totals }] = await Promise.all([searchParams, listFlyers(), flyerTotals()]);
  const today = kigaliDay();
  const live = flyers.filter((flyer) => flyerStatus(flyer, today) === "live").length;
  let recentViews = 0;
  let recentClicks = 0;
  for (const value of totals.values()) {
    recentViews += value.recentViews;
    recentClicks += value.recentClicks;
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Ads"
        title="Flyers"
        description="Advertisers' flyers on the board, the Internships page and job adverts. With no flyer booked, the KS Applications and Sovira Tech cards show instead."
      />

      {saved ? (
        <p
          role="status"
          className="rounded-2xl border border-forest/25 bg-mint-50 px-5 py-3 text-sm font-semibold text-forest"
        >
          The flyer for {saved} is saved.
        </p>
      ) : null}
      {deleted ? (
        <p role="status" className="rounded-2xl border border-forest/25 bg-mint-50 px-5 py-3 text-sm font-semibold text-forest">
          The flyer is deleted.
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-semibold text-red-700"
        >
          {error}
        </p>
      ) : null}
      {!ok && flyers.length === 0 ? (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-800">
          No flyers are saved yet, or the record store could not be read just now.
        </p>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Flyers summary">
        <Kpi label="Live now" value={live} icon={<ImageIcon className="size-[18px]" />} />
        <Kpi label="Views, last 30 days" value={recentViews} icon={<EyeIcon className="size-[18px]" />} tone="blue" />
        <Kpi
          label="Clicks, last 30 days"
          value={recentClicks}
          icon={<ArrowUpRightIcon className="size-[18px]" />}
          tone="violet"
        />
        <Kpi
          label="Click rate"
          value={rate(recentClicks, recentViews)}
          icon={<SparkIcon className="size-[18px]" />}
          tone="amber"
        />
      </section>

      <section className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card>
          <CardHeader
            title="Booked flyers"
            description="Newest first. Views count when half a flyer is on screen; clicks when someone opens it."
          />
          <div className="mt-4">
            {flyers.length === 0 ? (
              <EmptyState icon={<ImageIcon className="size-6" />} title="No flyers yet">
                Add the first one with the form.
              </EmptyState>
            ) : (
              <DataTable
                minWidth="34rem"
                head={
                  <>
                    <th className={th}>Flyer</th>
                    <th className={`${th} hidden 2xl:table-cell`}>Runs</th>
                    <th className={th}>Status</th>
                    <th className={th}>Results</th>
                    <th className={th}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </>
                }
              >
                <tbody>
                  {flyers.map((flyer) => {
                    const status = STATUS[flyerStatus(flyer, today)];
                    const count = totals.get(flyer.id) ?? {
                      views: 0,
                      clicks: 0,
                      recentViews: 0,
                      recentClicks: 0,
                    };
                    const showing = flyerStatus(flyer, today) === "live";
                    return (
                      <tr key={flyer.id} className={tr}>
                        <td className={td}>
                          <div className="flex min-w-0 items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element -- a staff thumbnail of an already small image */}
                            <img
                              src={`/flyers/${flyer.id}`}
                              alt=""
                              width={flyer.width}
                              height={flyer.height}
                              loading="lazy"
                              className={`shrink-0 rounded-lg border border-sage-200 object-cover ${
                                flyer.format === "banner" ? "h-10 w-24" : "h-16 w-13"
                              } ${showing ? "" : "opacity-50 grayscale"}`}
                            />
                            <div className="min-w-0">
                              <p className="max-w-[12rem] truncate font-semibold text-ink">{flyer.advertiser}</p>
                              <a
                                href={flyer.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block max-w-[12rem] truncate text-xs text-sage-600 hover:text-forest"
                              >
                                {flyer.href.replace(/^https?:\/\//, "")}
                              </a>
                              <p className="text-xs text-sage-500">{FLYER_FORMATS[flyer.format].label}</p>
                              <p className="text-xs text-sage-500 2xl:hidden">
                                {day(flyer.start)} – {day(flyer.end)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className={`${td} hidden text-[13px] whitespace-nowrap text-sage-700 2xl:table-cell`}>
                          {day(flyer.start)} – {day(flyer.end)}
                        </td>
                        <td className={td}>
                          <StatusPill tone={status.tone}>{status.label}</StatusPill>
                        </td>
                        <td className={`${td} whitespace-nowrap tabular-nums`}>
                          <span className="font-bold text-ink">
                            {count.views} {count.views === 1 ? "view" : "views"} · {count.clicks}{" "}
                            {count.clicks === 1 ? "click" : "clicks"}
                          </span>
                          <span className="block text-xs text-sage-500">
                            {rate(count.clicks, count.views)} click rate · {count.recentViews} views in 30 days
                          </span>
                        </td>
                        <td className={td}>
                          <div className="flex justify-end gap-2">
                            <form action={toggleFlyer}>
                              <input type="hidden" name="id" value={flyer.id} />
                              <input type="hidden" name="paused" value={flyer.paused ? "0" : "1"} />
                              <button type="submit" className={`${buttonQuiet} h-9 px-3`}>
                                {flyer.paused ? "Resume" : "Pause"}
                              </button>
                            </form>
                            <form action={deleteFlyer}>
                              <input type="hidden" name="id" value={flyer.id} />
                              <button
                                type="submit"
                                aria-label={`Delete the flyer for ${flyer.advertiser}`}
                                className={`${buttonQuiet} h-9 px-3 text-red-700 hover:border-red-300 hover:bg-red-50`}
                              >
                                <TrashIcon className="size-4" />
                              </button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </DataTable>
            )}
          </div>
        </Card>

        <Card className="h-fit">
          <CardHeader title="Add a flyer" description="JPG, PNG or WebP. Akazi shrinks it for phones." />
          <form
            action="/admin/flyers/upload"
            method="post"
            encType="multipart/form-data"
            className="mt-4 grid gap-4 px-5 pb-6 sm:px-6"
          >
            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-semibold text-ink">
                Advertiser
                <input name="advertiser" required maxLength={80} className={field} placeholder="KS Applications" />
              </label>
              <label className="grid gap-1.5 text-sm font-semibold text-ink">
                Link
                <input name="href" required className={field} placeholder="Website, or a phone number for WhatsApp" />
              </label>
            </div>
            <fieldset className="grid gap-2 md:grid-cols-2">
              <legend className="mb-2 text-sm font-semibold text-ink">Format</legend>
              {(Object.keys(FLYER_FORMATS) as (keyof typeof FLYER_FORMATS)[]).map((key, index) => (
                <label
                  key={key}
                  className="flex cursor-pointer gap-3 rounded-xl border border-sage-200 p-3 has-checked:border-forest has-checked:bg-mint-50"
                >
                  <input
                    type="radio"
                    name="format"
                    value={key}
                    defaultChecked={index === 0}
                    className="mt-1 accent-forest"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">
                      {FLYER_FORMATS[key].label} · {FLYER_FORMATS[key].size}
                    </span>
                    <span className="block text-xs leading-5 text-sage-600">{FLYER_FORMATS[key].hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1.5 text-sm font-semibold text-ink">
                First day
                <input type="date" name="start" defaultValue={today} required className={field} />
              </label>
              <label className="grid gap-1.5 text-sm font-semibold text-ink">
                Last day
                <input type="date" name="end" className={field} />
              </label>
            </div>
            <label className="grid gap-1.5 text-sm font-semibold text-ink">
              What the flyer says
              <input
                name="alt"
                maxLength={240}
                className={field}
                placeholder="For screen readers, e.g. KS Applications: scholarship applications done for you"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-ink">
              Image
              <input
                type="file"
                name="image"
                required
                accept="image/jpeg,image/png,image/webp"
                className="block w-full text-sm text-sage-700 file:mr-3 file:h-10 file:rounded-xl file:border-0 file:bg-sage-100 file:px-4 file:font-semibold file:text-ink hover:file:bg-sage-200"
              />
            </label>
            <button type="submit" className={`${buttonPrimary} justify-self-start px-6`}>
              Save flyer
            </button>
          </form>
        </Card>
      </section>
    </div>
  );
}
