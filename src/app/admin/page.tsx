import Link from "next/link";
import { Suspense } from "react";
import { login, markReviewed } from "./actions";
import { AreaChart, Bars, Donut, Sparkline } from "@/components/console/charts";
import {
  ArrowUpRightIcon,
  BellIcon,
  BriefcaseIcon,
  CheckIcon,
  EyeIcon,
  GlobeIcon,
  LockIcon,
  MailIcon,
  RefreshIcon,
  SparkIcon,
  UsersIcon,
} from "@/components/console/icons";
import { Avatar, Card, CardHeader, CardLink, Delta, EmptyState, Kpi, StatusPill, buttonPrimary, field } from "@/components/console/ui";
import { LogoMark } from "@/components/logo";
import { isAdmin } from "@/lib/admin-auth";
import { mailConfigured } from "@/lib/alerts";
import { getAdminSnapshot } from "@/lib/jobs";
import { getMailLog, getRecentOpens, getSourceRows } from "@/lib/staff-directory";
import { getStaffStats } from "@/lib/staff-stats";
import { formatPosted } from "@/lib/url";

type Search = { error?: string | string[] };

export const metadata = {
  title: "Staff",
  robots: { index: false, follow: false },
};

export default function AdminPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f3f6f4]" />}>
      <AdminPanel searchParams={searchParams} />
    </Suspense>
  );
}

function formatDay(ymd: string) {
  const [year, month, day] = ymd.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Kigali", hour: "numeric", hourCycle: "h23" }).format(new Date()),
  );
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function LoginScreen({ failed }: { failed: boolean }) {
  return (
    <div className="grid min-h-screen bg-[#f3f6f4] lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-[#0d221c] p-12 text-white lg:flex lg:flex-col">
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_10%_10%,rgba(95,191,153,0.28),transparent_60%),radial-gradient(60%_50%_at_90%_90%,rgba(245,185,66,0.16),transparent_60%)]" />
        <div className="relative flex items-center gap-3">
          <LogoMark className="size-10" />
          <span className="text-xl font-extrabold tracking-[-0.03em]">Akazi</span>
        </div>
        <div className="relative mt-auto max-w-md">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#8fb5a6] uppercase">Staff console</p>
          <h1 className="mt-3 text-4xl leading-[1.1] font-extrabold tracking-[-0.03em]">
            Everything happening on the board, in one place.
          </h1>
          <p className="mt-4 text-base leading-7 text-[#c3d6ce]">
            Visits, alert signups, openings, mail, and the career pages Akazi reads every day.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-3">
            {[
              { icon: <UsersIcon className="size-5" />, label: "Visitors" },
              { icon: <BriefcaseIcon className="size-5" />, label: "Openings" },
              { icon: <BellIcon className="size-5" />, label: "Alerts" },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                <span className="text-[#5fbf99]">{item.icon}</span>
                <p className="mt-3 text-sm font-semibold">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center px-4 py-16 sm:px-8">
        <form action={login} className="w-full max-w-[400px]">
          <div className="flex items-center gap-3 lg:hidden">
            <LogoMark className="size-10" />
            <span className="text-xl font-extrabold tracking-[-0.03em]">Akazi</span>
          </div>
          <span className="mt-10 inline-flex size-12 items-center justify-center rounded-2xl bg-white text-forest shadow-[0_8px_24px_-12px_rgba(16,24,20,0.25)] lg:mt-0">
            <LockIcon className="size-6" />
          </span>
          <h2 className="mt-6 text-3xl font-extrabold tracking-[-0.03em] text-ink">Welcome back</h2>
          <p className="mt-2 text-sm leading-6 text-[#5f6b66]">Sign in with the staff password to open the console.</p>
          <label className="mt-8 block">
            <span className="mb-1.5 block text-sm font-semibold text-ink">Password</span>
            <input name="password" type="password" required autoComplete="current-password" autoFocus className={field} />
          </label>
          {failed ? (
            <p className="mt-3 rounded-xl bg-[#fdecea] px-3 py-2 text-sm font-medium text-[#b42318]" role="alert">
              That password did not match. Try again.
            </p>
          ) : null}
          <button type="submit" className={`${buttonPrimary} mt-5 w-full`}>
            Sign in
          </button>
          <p className="mt-6 text-xs leading-5 text-[#8a9690]">Staff only. Sessions last 14 days on this device.</p>
        </form>
      </div>
    </div>
  );
}

async function AdminPanel({ searchParams }: { searchParams: Promise<Search> }) {
  const configured = Boolean(process.env.ADMIN_PASSWORD?.trim());
  if (!configured) {
    return <p className="px-4 py-16 text-[#5f6b66]">Set ADMIN_PASSWORD in .env.local, then restart the site.</p>;
  }

  if (!(await isAdmin())) {
    const search = await searchParams;
    const failed = (Array.isArray(search.error) ? search.error[0] : search.error) === "1";
    return <LoginScreen failed={failed} />;
  }

  const [{ fresh, runs, activeCount, newCount }, stats, recent, mail, sources] = await Promise.all([
    getAdminSnapshot(),
    getStaffStats(),
    getRecentOpens(),
    getMailLog(),
    getSourceRows(),
  ]);
  const latest = runs.find((run) => run.status !== "running") ?? runs[0];
  const mailReady = mailConfigured();
  const daily = stats.days.map((day) => day.people);
  const dailyVisits = stats.days.map((day) => day.visits);
  const failedSources = latest?.notes ? latest.notes.split("\n").filter((line) => line.trim()).length : 0;

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-forest uppercase">Overview</p>
          <h1 className="mt-1 text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-ink sm:text-[32px]">
            {greeting()}, team
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5f6b66]">
            {stats.today.people} {stats.today.people === 1 ? "person has" : "people have"} visited today, and {newCount}{" "}
            {newCount === 1 ? "opening is" : "openings are"} waiting for review.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/report" className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#e2e8e5] bg-white px-4 text-sm font-semibold text-ink hover:border-forest/40">
            Create report
          </Link>
          <Link href="/admin/openings" className={buttonPrimary}>
            <BriefcaseIcon className="size-4" />
            Review openings
          </Link>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key numbers">
        <Kpi
          label="People this week"
          value={stats.week.people}
          icon={<UsersIcon className="size-[18px]" />}
          chart={<Sparkline values={daily} />}
          footer={<Delta now={stats.week.people} before={stats.lastWeek.people} suffix="vs last week" />}
        />
        <Kpi
          label="Page visits this month"
          value={stats.month.visits}
          icon={<EyeIcon className="size-[18px]" />}
          tone="blue"
          chart={<Sparkline values={dailyVisits} tone="#2856c5" />}
          footer={<Delta now={stats.month.visits} before={stats.lastMonth.visits} suffix="vs last month" />}
        />
        <Kpi
          label="Alert signups"
          value={stats.signupsTotal}
          icon={<BellIcon className="size-[18px]" />}
          tone="amber"
          footer={<Delta now={stats.signupsThisMonth} before={stats.signupsLastMonth} suffix={`${stats.signupsThisMonth} this month`} />}
        />
        <Kpi
          label="Open roles"
          value={activeCount}
          icon={<BriefcaseIcon className="size-[18px]" />}
          tone="violet"
          footer={
            <span className="text-xs text-[#6b7772]">
              <span className="font-bold text-ink">{newCount}</span> not reviewed · {sources.length} sources
            </span>
          }
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <CardHeader
            title="Traffic"
            description="People and page visits per week, the last eight weeks. Weeks start Monday, Rwanda time."
            action={
              <div className="flex gap-6 text-right">
                <div>
                  <p className="text-[11px] font-semibold text-[#7b8782] uppercase">Today</p>
                  <p className="text-lg font-extrabold tabular-nums">{stats.today.people}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#7b8782] uppercase">All time</p>
                  <p className="text-lg font-extrabold tabular-nums">{stats.all.people.toLocaleString("en-GB")}</p>
                </div>
              </div>
            }
          />
          <div className="px-3 pt-4 pb-5 sm:px-5">
            <AreaChart
              points={stats.weeks.map((week) => ({ label: week.label, a: week.people, b: week.visits }))}
              series={{ a: "People", b: "Page visits" }}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="What people open" description="Job page opens by type, this month." />
          <div className="px-5 pt-5 pb-6 sm:px-6">
            <Donut rows={stats.functions.map((row) => ({ label: row.label, value: row.visits }))} centerLabel="opens" />
          </div>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Alert signups" description="New signups per month." action={<CardLink href="/admin/alerts">View all</CardLink>} />
          <div className="px-5 pt-6 pb-5 sm:px-6">
            <Bars points={stats.signupMonths.map((month) => ({ label: month.label, value: month.count }))} label="Alert signups per month" />
          </div>
        </Card>
        <Card>
          <CardHeader title="Monthly visits" description="Page visits per month." />
          <div className="px-5 pt-6 pb-5 sm:px-6">
            <Bars points={stats.months.map((month) => ({ label: month.label, value: month.visits }))} label="Page visits per month" />
          </div>
        </Card>
        <Card className="flex flex-col">
          <CardHeader title="System health" description="Collection and email at a glance." />
          <ul className="grid grid-cols-1 gap-3 px-5 pt-5 pb-6 sm:px-6">
            <li className="flex min-w-0 items-center gap-3 rounded-2xl bg-[#f6f9f7] p-3.5">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-white text-forest shadow-sm">
                <RefreshIcon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">Last collection</span>
                <span className="block truncate text-xs text-[#6b7772]">
                  {latest ? `${formatPosted(latest.startedAt)} · ${latest.jobsSeen} seen · ${latest.jobsNew} new` : "No crawl yet"}
                </span>
              </span>
              {latest ? (
                <StatusPill
                  tone={latest.status === "ok" ? "green" : latest.status === "running" ? "blue" : latest.status === "error" ? "red" : "amber"}
                >
                  {latest.status === "ok" ? "Healthy" : latest.status === "partial" ? "Partial" : latest.status === "error" ? "Failed" : "Running"}
                </StatusPill>
              ) : null}
            </li>
            <li className="flex min-w-0 items-center gap-3 rounded-2xl bg-[#f6f9f7] p-3.5">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-white text-forest shadow-sm">
                <MailIcon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">Alert email</span>
                <span className="block truncate text-xs text-[#6b7772]">
                  {mail.summary.sent} sent · {mail.summary.queued} queued · {mail.summary.failed} failed
                </span>
              </span>
              <StatusPill tone={mailReady ? "green" : "amber"}>{mailReady ? "Ready" : "Not set up"}</StatusPill>
            </li>
            <li className="flex min-w-0 items-center gap-3 rounded-2xl bg-[#f6f9f7] p-3.5">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-white text-forest shadow-sm">
                <GlobeIcon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">Career pages</span>
                <span className="block truncate text-xs text-[#6b7772]">
                  {sources.length} sources · {sources.filter((source) => source.openCount > 0).length} with open roles
                </span>
              </span>
              <StatusPill tone={failedSources > 0 ? "amber" : "green"}>{failedSources > 0 ? `${failedSources} notes` : "Healthy"}</StatusPill>
            </li>
          </ul>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Recently opened roles"
            description="Job pages people opened most recently."
            action={<CardLink href="/admin/openings">All openings</CardLink>}
          />
          {recent.length === 0 ? (
            <EmptyState icon={<EyeIcon className="size-6" />} title="No job page opened yet" />
          ) : (
            <ul className="mt-3 px-2 pb-3">
              {recent.map((item) => (
                <li key={`${item.href}-${item.day}`}>
                  <Link href={item.href} target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-[#f6f9f7]">
                    <Avatar name={item.company} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{item.title}</span>
                      <span className="block truncate text-xs text-[#6b7772]">{item.company}</span>
                    </span>
                    <span className="text-right">
                      <span className="block text-sm font-bold text-ink tabular-nums">{item.views}</span>
                      <span className="block text-xs text-[#8a9690]">{formatDay(item.day)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="New openings"
            description={newCount > 0 ? `${newCount} collected since the last review.` : "Everything has been reviewed."}
            action={
              newCount > 0 ? (
                <form action={markReviewed}>
                  <button type="submit" className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-forest px-3 text-[13px] font-semibold text-white hover:bg-forest-deep">
                    <CheckIcon className="size-4" />
                    Mark all as seen
                  </button>
                </form>
              ) : null
            }
          />
          {fresh.length === 0 ? (
            <EmptyState icon={<SparkIcon className="size-6" />} title="You are all caught up">
              New openings appear here after each collection.
            </EmptyState>
          ) : (
            <ul className="mt-3 px-2 pb-3">
              {fresh.slice(0, 7).map((job) => (
                <li key={job.id}>
                  <Link href={`/jobs/${job.publicId}`} target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-[#f6f9f7]">
                    <Avatar name={job.company} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{job.title}</span>
                      <span className="block truncate text-xs text-[#6b7772]">{job.company}</span>
                    </span>
                    {job.isActive ? (
                      <span className="text-xs text-[#8a9690]">{formatPosted(job.firstSeenAt)}</span>
                    ) : (
                      <StatusPill tone="gray">Unlisted</StatusPill>
                    )}
                    <ArrowUpRightIcon className="size-4 shrink-0 text-[#9aa5a0]" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <p className="flex items-center gap-2 text-xs text-[#8a9690]">
        <LockIcon className="size-3.5" />
        Visit counts, signups, mail history, and reviewed openings are kept when the site is rebuilt. A person is one browser;
        a visit is one page they open, once per day.
      </p>
    </div>
  );
}
