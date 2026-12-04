import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckIcon, MailIcon, RefreshIcon, CloseIcon } from "@/components/console/icons";
import { Avatar, Card, CardHeader, DataTable, EmptyState, Kpi, PageHeader, StatusPill, td, th, tr } from "@/components/console/ui";
import { isAdmin } from "@/lib/admin-auth";
import { mailConfigured } from "@/lib/alerts";
import { getMailLog } from "@/lib/staff-directory";
import { formatPosted } from "@/lib/url";

export const metadata = {
  title: "Mail",
  robots: { index: false, follow: false },
};

const TONES = { sent: "green", queued: "amber", failed: "red" } as const;

export default async function MailPage() {
  if (!(await isAdmin())) redirect("/admin");
  const ready = mailConfigured();
  const { summary, rows } = await getMailLog();
  const total = summary.sent + summary.queued + summary.failed;
  const rate = total === 0 ? 0 : Math.round((summary.sent / total) * 100);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="People"
        title="Mail"
        description={
          ready
            ? "Email is ready. One note can cover several roles. Matches go out when someone signs up and when a new opening is collected."
            : "Email is not set up, so matches are saved here as queued until mail settings are added on the host."
        }
        actions={<StatusPill tone={ready ? "green" : "amber"}>{ready ? "Sending is on" : "Sending is off"}</StatusPill>}
      />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Mail summary">
        <Kpi label="Sent" value={summary.sent} icon={<CheckIcon className="size-[18px]" />} />
        <Kpi label="Queued" value={summary.queued} icon={<RefreshIcon className="size-[18px]" />} tone="amber" />
        <Kpi label="Failed" value={summary.failed} icon={<CloseIcon className="size-[18px]" />} tone="red" />
        <Kpi
          label="Delivery rate"
          value={total === 0 ? "—" : `${rate}%`}
          icon={<MailIcon className="size-[18px]" />}
          tone="blue"
          footer={
            <span className="block h-1.5 overflow-hidden rounded-full bg-[#eef2f0]">
              <span className="block h-full rounded-full bg-forest" style={{ width: `${rate}%` }} />
            </span>
          }
        />
      </section>
      <Card>
        <CardHeader title="Recent notes" description="The latest 40 alert emails, newest first." />
        <div className="mt-4">
          {rows.length === 0 ? (
            <EmptyState icon={<MailIcon className="size-6" />} title="No alert emails yet">
              Signups are listed under{" "}
              <Link href="/admin/alerts" className="font-semibold text-forest underline-offset-4 hover:underline">
                Alerts
              </Link>
              .
            </EmptyState>
          ) : (
            <DataTable
              minWidth="46rem"
              head={
                <>
                  <th className={th}>Person</th>
                  <th className={th}>Roles</th>
                  <th className={th}>Status</th>
                  <th className={th}>When</th>
                </>
              }
            >
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className={tr}>
                    <td className={td}>
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={row.name || row.email} />
                        <div className="min-w-0">
                          <p className="max-w-[14rem] truncate font-semibold text-ink">{row.name}</p>
                          <p className="max-w-[14rem] truncate text-xs text-[#6b7772]">{row.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className={`${td} max-w-[20rem] text-[13px] text-[#4b5753]`}>{row.title}</td>
                    <td className={td}>
                      <StatusPill tone={TONES[row.status as keyof typeof TONES] ?? "gray"}>
                        {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
                      </StatusPill>
                      {row.detail ? <p className="mt-1 max-w-[16rem] text-xs text-[#8a9690]">{row.detail}</p> : null}
                    </td>
                    <td className={`${td} whitespace-nowrap text-[#6b7772]`}>{formatPosted(row.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
        </div>
      </Card>
    </div>
  );
}
