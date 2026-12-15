import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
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

/**
 * Today's date in Kigali. The layout is built ahead of time for prefetching, with the login cookie already read, so
 * the clock is only read once a real request arrives; until then the header simply shows no date.
 */
async function Today() {
  await connection();
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Kigali",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) return children;
  const counts = {
    openRoles: count("SELECT COUNT(*) AS total FROM jobs WHERE is_active = 1"),
    mailReady: mailConfigured(),
  };
  const today = (
    <Suspense fallback={null}>
      <Today />
    </Suspense>
  );
  return (
    <ConsoleShell counts={counts} today={today}>
      {children}
    </ConsoleShell>
  );
}
