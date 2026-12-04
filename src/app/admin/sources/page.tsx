import { redirect } from "next/navigation";
import { ArrowUpRightIcon, BriefcaseIcon, GlobeIcon, RefreshIcon, SparkIcon } from "@/components/console/icons";
import { Avatar, Card, CardHeader, DataTable, EmptyState, Kpi, PageHeader, StatusPill, td, th, tr } from "@/components/console/ui";
import { isAdmin } from "@/lib/admin-auth";
import { getAdminSnapshot } from "@/lib/jobs";
import { getSourceRows } from "@/lib/staff-directory";
import { formatPosted } from "@/lib/url";

export const metadata = {
  title: "Sources",
  robots: { index: false, follow: false },
};

const RUN_TONE = { ok: "green", partial: "amber", error: "red", running: "blue" } as const;
const RUN_LABEL = { ok: "Healthy", partial: "Partial", error: "Failed", running: "Running" } as const;

export default async function SourcesPage() {
  if (!(await isAdmin())) redirect("/admin");
  const [sources, { runs }] = await Promise.all([getSourceRows(), getAdminSnapshot()]);
  // A run still in progress has no totals yet, so the numbers come from the last finished one.
  const latest = runs.find((run) => run.status !== "running") ?? runs[0];
  const maxOpen = Math.max(1, ...sources.map((source) => source.openCount));
  const totalOpen = sources.reduce((sum, source) => sum + source.openCount, 0);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Data"
        title="Sources"
        description="Career pages Akazi reads. A failed read does not remove that employer's current openings."
      />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Sources summary">
        <Kpi label="Career pages" value={sources.length} icon={<GlobeIcon className="size-[18px]" />} />
        <Kpi label="Open roles from them" value={totalOpen} icon={<BriefcaseIcon className="size-[18px]" />} tone="blue" />
        <Kpi label="Seen in last collection" value={latest?.jobsSeen ?? 0} icon={<RefreshIcon className="size-[18px]" />} tone="violet" />
        <Kpi label="New in last collection" value={latest?.jobsNew ?? 0} icon={<SparkIcon className="size-[18px]" />} tone="amber" />
      </section>

      <section className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader title="Career pages" description="Most open roles first." />
          <div className="mt-4">
            {sources.length === 0 ? (
              <EmptyState icon={<GlobeIcon className="size-6" />} title="No career pages collected yet" />
            ) : (
              <DataTable
                minWidth="40rem"
                head={
                  <>
                    <th className={th}>Employer</th>
                    <th className={th}>Feed</th>
                    <th className={th}>Open roles</th>
                    <th className={th}>All seen</th>
                  </>
                }
              >
                <tbody>
                  {sources.map((source) => (
                    <tr key={source.id} className={tr}>
                      <td className={td}>
                        <a
                          href={source.careerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex min-w-0 items-center gap-3"
                        >
                          <Avatar name={source.name} />
                          <span className="max-w-[16rem] truncate font-semibold text-ink group-hover:text-forest">{source.name}</span>
                          <ArrowUpRightIcon className="size-3.5 shrink-0 text-[#9aa5a0] group-hover:text-forest" />
                        </a>
                      </td>
                      <td className={td}>
                        <span className="rounded-lg bg-[#f1f4f2] px-2 py-1 text-xs font-semibold capitalize text-[#4b5753]">{source.type}</span>
                      </td>
                      <td className={td}>
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 font-bold text-ink tabular-nums">{source.openCount}</span>
                          <span className="h-1.5 w-20 overflow-hidden rounded-full bg-[#eef2f0]">
                            <span className="block h-full rounded-full bg-forest" style={{ width: `${(source.openCount / maxOpen) * 100}%` }} />
                          </span>
                        </div>
                      </td>
                      <td className={`${td} text-[#6b7772] tabular-nums`}>{source.totalCount}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )}
          </div>
        </Card>

        <Card className="h-fit 2xl:sticky 2xl:top-24">
          <CardHeader title="Recent collections" description="The last runs, newest first." />
          {runs.length === 0 ? (
            <EmptyState icon={<RefreshIcon className="size-6" />} title="No collection has run yet" />
          ) : (
            <ol className="mt-4 grid gap-0 px-5 pb-5 sm:px-6">
              {runs.map((run, index) => (
                <li key={run.id} className="relative flex gap-3 pb-5 last:pb-0">
                  {index < runs.length - 1 ? <span className="absolute top-6 bottom-0 left-[7px] w-px bg-[#e6ece9]" aria-hidden="true" /> : null}
                  <span
                    className={`relative mt-1 size-[15px] shrink-0 rounded-full border-[3px] border-white ring-1 ${
                      run.status === "ok"
                        ? "bg-[#16a34a] ring-[#bbe5cc]"
                        : run.status === "error"
                          ? "bg-[#ef4444] ring-[#f6c6c1]"
                          : run.status === "running"
                            ? "bg-[#3b82f6] ring-[#c7dafc]"
                            : "bg-[#f59e0b] ring-[#f8deb0]"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">{formatPosted(run.startedAt)}</p>
                      <StatusPill tone={RUN_TONE[run.status as keyof typeof RUN_TONE] ?? "gray"}>
                        {RUN_LABEL[run.status as keyof typeof RUN_LABEL] ?? run.status}
                      </StatusPill>
                    </div>
                    <p className="mt-0.5 text-xs text-[#6b7772]">
                      {run.sourcesChecked} pages · {run.jobsSeen} seen · {run.jobsNew} new
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </section>

      {latest?.notes ? (
        <Card>
          <CardHeader title="Notes from the last collection" description="Pages that could not be read fully." />
          <pre className="mx-5 mt-4 mb-5 overflow-x-auto rounded-2xl bg-[#f6f9f7] p-4 font-sans text-[13px] leading-6 whitespace-pre-wrap text-[#4b5753] sm:mx-6">
            {latest.notes}
          </pre>
        </Card>
      ) : null}
    </div>
  );
}
