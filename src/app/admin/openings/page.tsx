import { redirect } from "next/navigation";
import { BriefcaseIcon, CalendarIcon, EyeIcon, SparkIcon } from "@/components/console/icons";
import { Kpi, PageHeader } from "@/components/console/ui";
import { OpeningTable } from "@/components/opening-table";
import { isAdmin } from "@/lib/admin-auth";
import { deadlineKind } from "@/lib/organize";
import { getOpeningRows } from "@/lib/staff-directory";

export const metadata = {
  title: "Openings",
  robots: { index: false, follow: false },
};

export default async function OpeningsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  if (!(await isAdmin())) redirect("/admin");
  const [rows, search] = await Promise.all([getOpeningRows(), searchParams]);
  const q = (Array.isArray(search.q) ? search.q[0] : search.q)?.slice(0, 120) ?? "";
  const open = rows.filter((row) => row.active);
  const fresh = rows.filter((row) => row.isNew).length;
  const soon = open.filter((row) => deadlineKind(row.deadline) === "soon").length;
  const opens = rows.reduce((sum, row) => sum + row.views, 0);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Insights"
        title="Openings"
        description="Every role Akazi has collected. Opens are how many people viewed a job page; one person counts once per day."
      />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Openings summary">
        <Kpi label="Open roles" value={open.length} icon={<BriefcaseIcon className="size-[18px]" />} />
        <Kpi label="Not reviewed" value={fresh} icon={<SparkIcon className="size-[18px]" />} tone="blue" />
        <Kpi label="Closing within 3 weeks" value={soon} icon={<CalendarIcon className="size-[18px]" />} tone="amber" />
        <Kpi label="Job page opens" value={opens} icon={<EyeIcon className="size-[18px]" />} tone="violet" />
      </section>
      <OpeningTable rows={rows} initialQuery={q} />
    </div>
  );
}
