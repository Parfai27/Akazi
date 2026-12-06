import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { CountUp } from "@/components/console/count-up";
import { BellIcon, BriefcaseIcon, CalendarIcon, EyeIcon, GlobeIcon, MailIcon, SparkIcon, UsersIcon } from "@/components/console/icons";
import { Card, Delta, PageHeader } from "@/components/console/ui";
import { sqlite } from "@/db";
import { isAdmin } from "@/lib/admin-auth";
import { getAdminSnapshot } from "@/lib/jobs";
import { getAlertRows, getMailLog, getSourceRows } from "@/lib/staff-directory";
import { getStaffStats } from "@/lib/staff-stats";

export const metadata = {
  title: "Numbers",
  robots: { index: false, follow: false },
};

const MILESTONES = [100, 500, 1_000, 2_500, 5_000, 10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];

function count(sql: string) {
  const row = sqlite().prepare(sql).get() as { total: number } | undefined;
  return Number(row?.total ?? 0);
}

function percent(part: number, whole: number) {
  return whole === 0 ? 0 : Math.round((part / whole) * 1000) / 10;
}

function Stat({
  label,
  value,
  suffix,
  note,
  delta,
}: {
  label: string;
  value: number;
  suffix?: string;
  note?: ReactNode;
  delta?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col rounded-2xl border border-[#eef2f0] bg-[#fbfcfb] p-4">
      <p className="text-[13px] font-semibold text-[#5f6b66]">{label}</p>
      <p className="mt-2 text-[30px] leading-none font-extrabold tracking-[-0.03em] text-ink">
        <CountUp value={value} suffix={suffix} />
      </p>
      {delta ? <div className="mt-2.5">{delta}</div> : null}
      {note ? <p className="mt-2 text-xs leading-5 text-[#7b8782]">{note}</p> : null}
    </div>
  );
}

function Group({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="flex items-center gap-2.5 text-base font-bold text-ink">
        <span className="inline-flex size-8 items-center justify-center rounded-xl bg-[#e5f5ee] text-forest">{icon}</span>
        {title}
      </h2>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>
    </Card>
  );
}

export default async function NumbersPage() {
  if (!(await isAdmin())) redirect("/admin");
  const [stats, snapshot, sources, mail, signups] = await Promise.all([
    getStaffStats(),
    getAdminSnapshot(),
    getSourceRows(),
    getMailLog(),
    getAlertRows(),
  ]);
  const { records } = stats;
  const totalRoles = count("SELECT COUNT(*) AS total FROM jobs");
  const closedRoles = count("SELECT COUNT(*) AS total FROM jobs WHERE is_active = 0");
  const employers = count("SELECT COUNT(DISTINCT company) AS total FROM jobs WHERE is_active = 1");
  const withCv = signups.filter((row) => row.hasCv).length;
  const mailTotal = mail.summary.sent + mail.summary.queued + mail.summary.failed;

  const allVisits = stats.all.visits;
  const next = MILESTONES.find((mark) => mark > allVisits) ?? allVisits;
  const previous = [...MILESTONES].reverse().find((mark) => mark <= allVisits) ?? 0;
  const progress = next === previous ? 100 : Math.round(((allVisits - previous) / (next - previous)) * 100);
  const maxDay = Math.max(1, ...stats.days.map((day) => day.visits));

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Insights"
        title="Numbers"
        description="Every count Akazi keeps, in one place. A person is one browser; a visit is one page they open, counted once per page each day, in Rwanda time."
      />

      <section className="relative overflow-hidden rounded-[24px] bg-[#0d221c] p-6 text-white sm:p-8" aria-labelledby="all-time-title">
        <div className="absolute inset-0 bg-[radial-gradient(70%_80%_at_0%_0%,rgba(95,191,153,0.3),transparent_60%),radial-gradient(50%_70%_at_100%_100%,rgba(245,185,66,0.18),transparent_60%)]" />
        <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-end">
          <div className="min-w-0">
            <p id="all-time-title" className="text-xs font-semibold tracking-[0.16em] text-[#8fb5a6] uppercase">
              Total visits, all time
            </p>
            <p className="mt-3 text-[56px] leading-none font-extrabold tracking-[-0.04em] sm:text-[80px]">
              <CountUp value={allVisits} />
            </p>
            <p className="mt-4 text-sm leading-6 text-[#c3d6ce]">
              From <span className="font-bold text-white tabular-nums">{stats.all.people.toLocaleString("en-GB")}</span> people
              {records.firstDay ? (
                <>
                  {" "}since <span className="font-bold text-white">{records.firstDay}</span>, over{" "}
                  <span className="font-bold text-white tabular-nums">{records.daysCounted}</span> days with visits
                </>
              ) : null}
              .
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold text-[#c3d6ce]">Next milestone</p>
              <p className="text-lg font-extrabold tabular-nums">{next.toLocaleString("en-GB")}</p>
            </div>
            <div
              className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-label="Progress to the next visit milestone"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div className="h-full rounded-full bg-gradient-to-r from-[#5fbf99] to-[#f5b942]" style={{ width: `${Math.max(progress, 2)}%` }} />
            </div>
            <p className="mt-2.5 text-xs text-[#a9c3b9]">
              {next > allVisits ? (
                <>
                  <span className="font-bold text-white tabular-nums">{(next - allVisits).toLocaleString("en-GB")}</span> visits to go ·{" "}
                  {progress}% there
                </>
              ) : (
                "Every milestone on the list is passed."
              )}
            </p>
          </div>
        </div>
      </section>

      <Group icon={<UsersIcon className="size-[18px]" />} title="Visitors">
        <Stat label="Visits today" value={stats.today.visits} delta={<Delta now={stats.today.visits} before={stats.yesterday.visits} suffix="vs yesterday" />} />
        <Stat label="Visits this week" value={stats.week.visits} delta={<Delta now={stats.week.visits} before={stats.lastWeek.visits} suffix="vs last week" />} />
        <Stat label="Visits this month" value={stats.month.visits} delta={<Delta now={stats.month.visits} before={stats.lastMonth.visits} suffix="vs last month" />} />
        <Stat label="Visits, last 30 days" value={records.visits30} note={`About ${records.avgDailyVisits30} a day`} />
        <Stat label="People today" value={stats.today.people} delta={<Delta now={stats.today.people} before={stats.yesterday.people} suffix="vs yesterday" />} />
        <Stat label="People this week" value={stats.week.people} delta={<Delta now={stats.week.people} before={stats.lastWeek.people} suffix="vs last week" />} />
        <Stat label="People this month" value={stats.month.people} delta={<Delta now={stats.month.people} before={stats.lastMonth.people} suffix="vs last month" />} />
        <Stat label="People, all time" value={stats.all.people} />
      </Group>

      <Group icon={<SparkIcon className="size-[18px]" />} title="Records and habits">
        <Stat label="Best day ever" value={records.bestDay?.visits ?? 0} note={records.bestDay ? `visits on ${records.bestDay.label}` : "No visits yet"} />
        <Stat label="Daily average" value={records.avgDailyVisits30} note="Visits a day over the last 30 days" />
        <Stat label="Pages per person" value={stats.all.people === 0 ? 0 : Math.round((allVisits / stats.all.people) * 10) / 10} note="All-time visits divided by people" />
        <Stat
          label="Came back"
          value={percent(records.returningPeople, stats.all.people)}
          suffix="%"
          note={`${records.returningPeople.toLocaleString("en-GB")} people visited on more than one day`}
        />
      </Group>

      <Group icon={<BriefcaseIcon className="size-[18px]" />} title="Jobs">
        <Stat label="Open roles" value={snapshot.activeCount} />
        <Stat label="Roles collected, all time" value={totalRoles} note={`${closedRoles.toLocaleString("en-GB")} closed or removed`} />
        <Stat label="Not reviewed yet" value={snapshot.newCount} />
        <Stat label="Employers hiring" value={employers} note={`From ${sources.length} career pages`} />
        <Stat label="Job page opens, all time" value={records.jobOpensAll} />
        <Stat label="Job page opens this month" value={records.jobOpensMonth} />
        <Stat label="Opens per open role" value={snapshot.activeCount === 0 ? 0 : Math.round((records.jobOpensAll / snapshot.activeCount) * 10) / 10} />
        <Stat
          label="Career pages with roles"
          value={sources.filter((source) => source.openCount > 0).length}
          note={`of ${sources.length} pages read`}
        />
      </Group>

      <Group icon={<BellIcon className="size-[18px]" />} title="Alerts and mail">
        <Stat label="Alert signups, all time" value={stats.signupsTotal} />
        <Stat label="Signups this month" value={stats.signupsThisMonth} delta={<Delta now={stats.signupsThisMonth} before={stats.signupsLastMonth} suffix="vs last month" />} />
        <Stat label="Signed up with a CV" value={withCv} note={`${percent(withCv, signups.length)}% of signups`} />
        <Stat label="Signup rate" value={percent(stats.signupsTotal, stats.all.people)} suffix="%" note="Signups for every 100 people" />
        <Stat label="Alert emails sent" value={mail.summary.sent} />
        <Stat label="Waiting to send" value={mail.summary.queued} />
        <Stat label="Failed to send" value={mail.summary.failed} />
        <Stat label="Delivered" value={percent(mail.summary.sent, mailTotal)} suffix="%" note={mailTotal === 0 ? "No alert email yet" : `of ${mailTotal} emails`} />
      </Group>

      <Card className="p-5 sm:p-6">
        <h2 className="flex items-center gap-2.5 text-base font-bold text-ink">
          <span className="inline-flex size-8 items-center justify-center rounded-xl bg-[#e5f5ee] text-forest">
            <CalendarIcon className="size-[18px]" />
          </span>
          Visits by day, last 14 days
        </h2>
        <ol className="mt-5 grid grid-cols-7 gap-2 sm:gap-3">
          {stats.days.map((day, index) => {
            const level = day.visits === 0 ? 0 : Math.ceil((day.visits / maxDay) * 4);
            const tones = ["bg-[#f3f6f4] text-[#9aa5a0]", "bg-[#e5f5ee] text-[#137a52]", "bg-[#bfe6d4] text-[#0f5e41]", "bg-[#5fbf99] text-white", "bg-forest text-white"];
            const isToday = index === stats.days.length - 1;
            return (
              <li
                key={day.label}
                className={`flex aspect-square min-w-0 flex-col items-center justify-center rounded-xl sm:rounded-2xl ${tones[level]} ${
                  isToday ? "ring-2 ring-[#f5b942] ring-offset-2" : ""
                }`}
                title={`${day.label}: ${day.visits} visits, ${day.people} people`}
              >
                <span className="text-base font-extrabold tabular-nums sm:text-xl">{day.visits}</span>
                <span className="truncate text-[10px] font-semibold opacity-80 sm:text-[11px]">{isToday ? "Today" : day.label}</span>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 flex items-center gap-2 text-xs text-[#7b8782]">
          <EyeIcon className="size-3.5" />
          Darker squares had more visits. Hover a square for people that day.
        </p>
      </Card>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8a9690]">
        <span className="inline-flex items-center gap-1.5">
          <GlobeIcon className="size-3.5" />
          {sources.length} career pages read
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MailIcon className="size-3.5" />
          {mailTotal} alert emails recorded
        </span>
      </p>
    </div>
  );
}
