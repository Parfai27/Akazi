import { redirect } from "next/navigation";
import { AlertTable } from "@/components/alert-table";
import { BellIcon, CalendarIcon, FileIcon, UsersIcon } from "@/components/console/icons";
import { Card, EmptyState, Kpi, PageHeader } from "@/components/console/ui";
import { isAdmin } from "@/lib/admin-auth";
import { getAlertRows } from "@/lib/staff-directory";

export const instant = false;

export const metadata = {
  title: "Alerts",
  robots: { index: false, follow: false },
};

export default async function AlertsPage() {
  if (!(await isAdmin())) redirect("/admin");
  const rows = await getAlertRows();
  const month = new Date().toISOString().slice(0, 7);
  const thisMonth = rows.filter((row) => row.createdAt.startsWith(month)).length;
  const withCv = rows.filter((row) => row.hasCv).length;
  const withStudies = rows.filter((row) => row.studies.trim()).length;

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="People"
        title="Alert signups"
        description="People who agreed to be emailed when an opening matches their studies or CV. Remove someone if they ask to stop. These details are never sold."
      />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Signup summary">
        <Kpi label="All signups" value={rows.length} icon={<UsersIcon className="size-[18px]" />} />
        <Kpi label="This month" value={thisMonth} icon={<CalendarIcon className="size-[18px]" />} tone="blue" />
        <Kpi label="Shared a CV" value={withCv} icon={<FileIcon className="size-[18px]" />} tone="amber" />
        <Kpi label="Gave their studies" value={withStudies} icon={<BellIcon className="size-[18px]" />} tone="violet" />
      </section>
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={<BellIcon className="size-6" />} title="No one has signed up yet">
            Signups from the Alerts page on the site appear here.
          </EmptyState>
        </Card>
      ) : (
        <AlertTable rows={rows} />
      )}
    </div>
  );
}
