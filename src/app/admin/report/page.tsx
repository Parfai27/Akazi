import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Logo } from "@/components/logo";
import { BriefcaseIcon, CalendarIcon, CheckIcon, DownloadIcon, EyeIcon, ReportIcon } from "@/components/console/icons";
import { Card, EmptyState, Kpi, PageHeader, buttonPrimary, buttonQuiet, field } from "@/components/console/ui";
import { PrintReport } from "@/components/print-report";
import { isAdmin } from "@/lib/admin-auth";
import { reportGeneratedAt, validateReport, type ReportPlace, type ReportStatus } from "@/lib/report-range";
import { reportOpenings } from "@/lib/staff-report";

export const instant = false;

export const metadata = {
  title: "Report",
  robots: { index: false, follow: false },
};

type Search = { from?: string; to?: string; status?: string; place?: string };

const STATUSES: { id: ReportStatus; label: string }[] = [
  { id: "all", label: "All openings" },
  { id: "open", label: "Open" },
  { id: "closed", label: "Closed" },
];

const PLACES: { id: ReportPlace; label: string }[] = [
  { id: "all", label: "All places" },
  { id: "kigali", label: "Kigali" },
  { id: "rwanda", label: "Elsewhere in Rwanda" },
  { id: "remote", label: "Remote" },
];

function slashDate(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split("-");
  return year && month && day ? `${day}/${month}/${year}` : iso;
}

export default async function ReportPage({ searchParams }: { searchParams: Promise<Search> }) {
  if (!(await isAdmin())) redirect("/admin");
  const search = await searchParams;
  const submitted = search.from !== undefined || search.to !== undefined;
  if (submitted) await connection();
  const result = submitted ? validateReport(search) : null;
  const rows = result?.ok ? await reportOpenings(result.query) : [];
  const openCount = rows.filter((row) => row.status === "Open").length;
  const opens = rows.reduce((sum, row) => sum + row.views, 0);
  const statusLabel = result?.ok ? (STATUSES.find((item) => item.id === result.query.status)?.label ?? "All openings") : "All openings";
  const downloadQuery = result?.ok
    ? new URLSearchParams({
        from: result.query.from,
        to: result.query.to,
        status: result.query.status,
        place: result.query.place,
      }).toString()
    : "";
  const placeName = result?.ok ? (PLACES.find((item) => item.id === result.query.place)?.label ?? "All places") : "All places";

  return (
    <div>
      <style>{`@media print { .staff-chrome { display: none !important; } body { background: #fff; } }`}</style>
      <div className="grid gap-6 print:hidden">
        <PageHeader
          eyebrow="Insights"
          title="Reports"
          description="A list of the openings posted between two dates, by the employer's posting date, or the day Akazi found the role when no date is given. Print it, or download it as a PDF or spreadsheet."
        />
        <Card className="p-5 sm:p-6">
          <form action="/admin/report" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] lg:items-end">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-semibold text-ink">From</span>
              <input name="from" type="date" required defaultValue={search.from ?? ""} className={field} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-semibold text-ink">To</span>
              <input name="to" type="date" required defaultValue={search.to ?? ""} className={field} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-semibold text-ink">Status</span>
              <select name="status" defaultValue={search.status ?? "all"} className={field}>
                {STATUSES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-semibold text-ink">Place</span>
              <select name="place" defaultValue={search.place ?? "all"} className={field}>
                {PLACES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex gap-2">
              <button type="submit" className={`${buttonPrimary} flex-1 lg:flex-none`}>
                <ReportIcon className="size-4" />
                Generate
              </button>
              {result?.ok ? <PrintReport /> : null}
            </div>
          </form>
          {result?.ok ? (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-sage-200 pt-4">
              <span className="mr-1 text-[13px] font-semibold text-sage-600">Download</span>
              <a href={`/admin/export?kind=report&${downloadQuery}`} className={buttonQuiet}>
                <DownloadIcon className="size-4" />
                PDF
              </a>
              <a href={`/admin/export?kind=report-csv&${downloadQuery}`} className={buttonQuiet}>
                <DownloadIcon className="size-4" />
                Spreadsheet (CSV)
              </a>
            </div>
          ) : null}
          {result && !result.ok ? (
            <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700" role="alert">
              {result.error}
            </p>
          ) : null}
        </Card>
        {result?.ok ? (
          <section className="grid gap-4 sm:grid-cols-3" aria-label="Report summary">
            <Kpi label="Openings posted" value={rows.length} icon={<BriefcaseIcon className="size-[18px]" />} />
            <Kpi label="Still open" value={openCount} icon={<CheckIcon className="size-[18px]" />} tone="blue" />
            <Kpi label="Job page opens" value={opens} icon={<EyeIcon className="size-[18px]" />} tone="violet" />
          </section>
        ) : (
          <Card>
            <EmptyState icon={<CalendarIcon className="size-6" />} title="Choose a period">
              Pick two dates and select Generate. The report appears here, ready to print or save as PDF.
            </EmptyState>
          </Card>
        )}
      </div>

      {result?.ok ? (
        <article className="mx-auto mt-6 max-w-4xl rounded-2xl border border-sage-200 bg-card px-5 py-6 text-ink print:mt-0 print:max-w-none">
          <header className="grid items-start gap-4 border-b-2 border-forest pb-4 sm:grid-cols-[auto_1fr] sm:gap-6">
            <Logo />
            <div className="text-center">
              <p className="text-sm font-bold tracking-[0.14em]">AKAZI</p>
              <h2 className="mt-1 text-xl font-bold tracking-wide text-forest">STAFF REPORT</h2>
              <p className="mt-1 text-xs">Openings posted within the selected reporting period.</p>
              <p className="mt-1 text-xs">
                Period: {result.query.from} to {result.query.to} - Generated: {reportGeneratedAt()}
              </p>
            </div>
          </header>
          <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <span>
              <span className="font-semibold">Period:</span> {result.query.from} to {result.query.to}
            </span>
            <span>
              <span className="font-semibold">Status:</span> {statusLabel}
            </span>
            <span>
              <span className="font-semibold">Place:</span> {placeName}
            </span>
          </p>
          <h3 className="mt-5 border-t-2 border-forest pt-3 text-sm font-bold tracking-wide text-forest">OPENING RECORDS</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-forest text-xs font-bold tracking-wide text-card uppercase">
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Role</th>
                  <th className="px-3 py-2">Employer</th>
                  <th className="px-3 py-2">Posted</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2 text-right">Opens</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr className="border-b border-line">
                    <td colSpan={6} className="px-3 py-6 text-muted">
                      No openings were posted in this period.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, index) => (
                    <tr key={`${row.title}-${row.company}-${row.listedOn}-${index}`} className="border-b border-line">
                      <td className="px-3 py-2">{index + 1}</td>
                      <td className="px-3 py-2">{row.title}</td>
                      <td className="px-3 py-2">{row.company}</td>
                      <td className="px-3 py-2">{slashDate(row.listedOn)}</td>
                      <td className="px-3 py-2 font-semibold uppercase">{row.status}</td>
                      <td className="px-3 py-2 text-right">{row.views}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-full bg-forest px-5 py-3 text-sm font-bold text-card">
            <span>
              {rows.length} {rows.length === 1 ? "opening" : "openings"} · {openCount} open
            </span>
            <span>Opens: {opens}</span>
          </footer>
        </article>
      ) : null}
    </div>
  );
}
