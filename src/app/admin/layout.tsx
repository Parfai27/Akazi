import type { Metadata } from "next";
import { ConsoleShell } from "@/components/console/shell";
import { sqlite } from "@/db";
import { isAdmin } from "@/lib/admin-auth";
import { mailConfigured } from "@/lib/alerts";

export const metadata: Metadata = {
  title: "Staff",
  robots: { index: false, follow: false },
};

function count(sql: string) {
  const row = sqlite().prepare(sql).get() as { total: number } | undefined;
  return Number(row?.total ?? 0);
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) return children;
  const counts = {
    newOpenings: count("SELECT COUNT(*) AS total FROM jobs WHERE is_new = 1"),
    signups: count("SELECT COUNT(*) AS total FROM subscribers"),
    openRoles: count("SELECT COUNT(*) AS total FROM jobs WHERE is_active = 1"),
    mailReady: mailConfigured(),
  };
  const today = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Kigali",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  return (
    <ConsoleShell counts={counts} today={today}>
      {children}
    </ConsoleShell>
  );
}
