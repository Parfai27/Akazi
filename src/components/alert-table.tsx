"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { removeSubscriber } from "@/app/admin/actions";
import { BellIcon, DownloadIcon, EyeIcon, FileIcon, SearchIcon, TrashIcon } from "@/components/console/icons";
import { Avatar, Card, DataTable, EmptyState, StatusPill, buttonQuiet, field, td, th, tr } from "@/components/console/ui";
import type { AlertRow } from "@/lib/staff-directory";
import { formatPosted } from "@/lib/url";

export function AlertTable({ rows }: { rows: AlertRow[] }) {
  const [query, setQuery] = useState("");
  const [onlyCv, setOnlyCv] = useState(false);
  const [status, setStatus] = useState<"all" | "subscribed" | "unsubscribed">("all");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (onlyCv && !row.hasCv) return false;
      if (status === "subscribed" && row.unsubscribedAt) return false;
      if (status === "unsubscribed" && !row.unsubscribedAt) return false;
      return !q || `${row.name}\n${row.email}\n${row.studies}\n${row.unsubscribeReason}`.toLowerCase().includes(q);
    });
  }, [onlyCv, query, rows, status]);

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-6">
        <label className="relative block min-w-0 flex-1 sm:max-w-sm">
          <span className="sr-only">Search signups</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-sage-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, email, studies, or reason…"
            autoComplete="off"
            className={`${field} pl-10`}
          />
        </label>
        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-sage-200 bg-white px-3.5 text-sm font-semibold text-ink">
          <input type="checkbox" checked={onlyCv} onChange={(event) => setOnlyCv(event.target.checked)} className="size-4 accent-forest" />
          With a CV
        </label>
        <label className="block">
          <span className="sr-only">Show</span>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
            className={`${field} w-auto pr-8`}
          >
            <option value="all">Everyone</option>
            <option value="subscribed">Subscribed</option>
            <option value="unsubscribed">Unsubscribed</option>
          </select>
        </label>
        <a href="/admin/export?kind=alerts" className={`${buttonQuiet} ml-auto`}>
          <DownloadIcon className="size-4" />
          Export PDF
        </a>
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={<BellIcon className="size-6" />} title="No signups match">
          Try another name or email.
        </EmptyState>
      ) : (
        <DataTable
          minWidth="58rem"
          head={
            <>
              <th className={th}>Person</th>
              <th className={th}>Studies</th>
              <th className={th}>CV</th>
              <th className={th}>Alerts</th>
              <th className={th}>Signed up</th>
              <th className={th}>
                <span className="sr-only">Actions</span>
              </th>
            </>
          }
        >
          <tbody>
            {shown.map((row) => (
              <tr key={row.id} className={tr}>
                <td className={td}>
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={row.name || row.email} />
                    <div className="min-w-0">
                      <p className="max-w-[16rem] truncate font-semibold text-ink">{row.name}</p>
                      <a href={`mailto:${row.email}`} className="block max-w-[16rem] truncate text-xs text-forest">
                        {row.email}
                      </a>
                    </div>
                  </div>
                </td>
                <td className={td}>
                  <p className="line-clamp-2 max-w-[18rem] text-[13px] text-sage-700">{row.studies || "Not given"}</p>
                </td>
                <td className={td}>
                  {row.hasCv ? <StatusPill tone="green">Attached</StatusPill> : <StatusPill tone="gray">None</StatusPill>}
                </td>
                <td className={td}>
                  {row.unsubscribedAt ? (
                    <div className="max-w-[16rem]">
                      <StatusPill tone="red">Unsubscribed {formatPosted(row.unsubscribedAt)}</StatusPill>
                      <p className="mt-1 line-clamp-2 text-xs text-sage-600" title={row.unsubscribeReason || undefined}>
                        {row.unsubscribeReason || "No reason given"}
                      </p>
                    </div>
                  ) : (
                    <StatusPill tone="green">Subscribed</StatusPill>
                  )}
                </td>
                <td className={`${td} whitespace-nowrap text-sage-600`}>{formatPosted(row.createdAt)}</td>
                <td className={`${td} text-right`}>
                  <div className="flex items-center justify-end gap-1">
                    {row.hasCv ? (
                      <>
                        <Link
                          href={`/admin/alerts/${row.id}`}
                          aria-label={`View ${row.name}'s CV`}
                          title="View CV"
                          className="inline-flex size-8 items-center justify-center rounded-xl text-sage-600 hover:bg-mint-50 hover:text-forest"
                        >
                          <EyeIcon className="size-4" />
                        </Link>
                        <a
                          href={`/admin/alerts/${row.id}/cv`}
                          aria-label={`Download ${row.name}'s CV`}
                          title="Download CV"
                          className="inline-flex size-8 items-center justify-center rounded-xl text-sage-600 hover:bg-mint-50 hover:text-forest"
                        >
                          <FileIcon className="size-4" />
                        </a>
                      </>
                    ) : null}
                    <form
                      action={removeSubscriber}
                      onSubmit={(event) => {
                        if (!window.confirm(`Remove ${row.name} (${row.email}) from alerts? This cannot be undone.`)) event.preventDefault();
                      }}
                    >
                      <input type="hidden" name="id" value={row.id} />
                      <button
                        type="submit"
                        aria-label={`Remove ${row.name}`}
                        title="Remove from alerts"
                        className="inline-flex size-8 items-center justify-center rounded-xl text-sage-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <TrashIcon className="size-4" />
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
      <p className="border-t border-sage-200 px-4 py-3 text-sm text-sage-600 sm:px-6">
        <span className="font-semibold text-ink tabular-nums">{shown.length}</span> of{" "}
        <span className="font-semibold text-ink tabular-nums">{rows.length}</span> signups
      </p>
    </Card>
  );
}
