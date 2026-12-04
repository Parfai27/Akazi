"use client";

import { useMemo, useState } from "react";
import { ArrowUpRightIcon, BriefcaseIcon, ChevronIcon, DownloadIcon, SearchIcon } from "@/components/console/icons";
import { Avatar, Card, DataTable, EmptyState, StatusPill, buttonQuiet, field, td, th, tr } from "@/components/console/ui";
import type { OpeningRow } from "@/lib/staff-directory";
import { deadlineKind } from "@/lib/organize";
import { deadlineLabel } from "@/lib/url";

const PAGE = 15;
const STATUSES = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "new", label: "New" },
  { id: "soon", label: "Closing soon" },
  { id: "closed", label: "Closed" },
] as const;

type Status = (typeof STATUSES)[number]["id"];

function matches(row: OpeningRow, status: Status) {
  if (status === "open") return row.active;
  if (status === "closed") return !row.active;
  if (status === "new") return row.isNew;
  if (status === "soon") return row.active && deadlineKind(row.deadline) === "soon";
  return true;
}

export function OpeningTable({ rows, initialQuery = "" }: { rows: OpeningRow[]; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState<Status>("all");
  const [role, setRole] = useState("all");
  const [page, setPage] = useState(0);
  const roles = useMemo(() => [...new Set(rows.map((row) => row.role))].sort(), [rows]);
  const searched = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (q && !`${row.title}\n${row.company}\n${row.role}`.toLowerCase().includes(q)) return false;
      return role === "all" || row.role === role;
    });
  }, [query, role, rows]);
  const counts = useMemo(
    () => Object.fromEntries(STATUSES.map((item) => [item.id, searched.filter((row) => matches(row, item.id)).length])),
    [searched],
  ) as Record<Status, number>;
  const shown = useMemo(() => searched.filter((row) => matches(row, status)), [searched, status]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const current = Math.min(page, pages - 1);
  const slice = shown.slice(current * PAGE, current * PAGE + PAGE);
  const maxViews = Math.max(1, ...rows.map((row) => row.views));

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-1 border-b border-[#eef2f0] px-3 pt-3 sm:px-4" role="tablist" aria-label="Filter by status">
        {STATUSES.map((item) => {
          const active = status === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setStatus(item.id);
                setPage(0);
              }}
              className={`relative -mb-px inline-flex h-11 items-center gap-2 border-b-2 px-3 text-sm font-semibold ${
                active ? "border-forest text-ink" : "border-transparent text-[#6b7772] hover:text-ink"
              }`}
            >
              {item.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                  active ? "bg-[#e5f5ee] text-forest" : "bg-[#f1f4f2] text-[#6b7772]"
                }`}
              >
                {counts[item.id]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-6">
        <label className="relative block min-w-0 flex-1 sm:max-w-sm">
          <span className="sr-only">Search roles</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#8a9690]" />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(0);
            }}
            placeholder="Search role, employer, or type…"
            autoComplete="off"
            className={`${field} pl-10`}
          />
        </label>
        <label className="sr-only" htmlFor="role-filter">
          Job type
        </label>
        <select
          id="role-filter"
          value={role}
          onChange={(event) => {
            setRole(event.target.value);
            setPage(0);
          }}
          className={`${field.replace("w-full ", "")} w-auto min-w-44`}
        >
          <option value="all">All job types</option>
          {roles.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <a href="/admin/export?kind=openings" className={`${buttonQuiet} ml-auto`}>
          <DownloadIcon className="size-4" />
          Export CSV
        </a>
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={<BriefcaseIcon className="size-6" />} title="No roles match">
          Try another word, or clear the filters.
        </EmptyState>
      ) : (
        <DataTable
          minWidth="52rem"
          head={
            <>
              <th className={th}>Role</th>
              <th className={th}>Type</th>
              <th className={th}>Opens</th>
              <th className={th}>Deadline</th>
              <th className={th}>Status</th>
              <th className={th}>
                <span className="sr-only">Open</span>
              </th>
            </>
          }
        >
          <tbody>
            {slice.map((row) => {
              const soon = row.active && deadlineKind(row.deadline) === "soon";
              return (
                <tr key={row.id} className={tr}>
                  <td className={td}>
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={row.company} />
                      <div className="min-w-0">
                        <p className="max-w-[22rem] truncate font-semibold text-ink">{row.title}</p>
                        <p className="max-w-[22rem] truncate text-xs text-[#6b7772]">{row.company}</p>
                      </div>
                    </div>
                  </td>
                  <td className={td}>
                    <span className="rounded-lg bg-[#f1f4f2] px-2 py-1 text-xs font-semibold text-[#4b5753]">{row.role}</span>
                  </td>
                  <td className={td}>
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 font-bold text-ink tabular-nums">{row.views}</span>
                      <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-[#eef2f0] sm:block">
                        <span className="block h-full rounded-full bg-[#5fbf99]" style={{ width: `${(row.views / maxViews) * 100}%` }} />
                      </span>
                    </div>
                  </td>
                  <td className={`${td} whitespace-nowrap ${soon ? "font-semibold text-[#a15c07]" : "text-[#6b7772]"}`}>
                    {row.deadline ? deadlineLabel(row.deadline).replace(/^Deadline /, "") : <span className="text-[#9aa5a0]">No deadline</span>}
                  </td>
                  <td className={td}>
                    <div className="flex gap-1.5">
                      <StatusPill tone={row.active ? (soon ? "amber" : "green") : "gray"}>
                        {row.active ? (soon ? "Closing soon" : "Open") : "Closed"}
                      </StatusPill>
                      {row.isNew ? <StatusPill tone="blue">New</StatusPill> : null}
                    </div>
                  </td>
                  <td className={`${td} text-right`}>
                    <a
                      href={row.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${row.title} on the site`}
                      className="inline-flex size-8 items-center justify-center rounded-lg text-[#8a9690] hover:bg-[#eef6f2] hover:text-forest"
                    >
                      <ArrowUpRightIcon className="size-4" />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eef2f0] px-4 py-3 text-sm sm:px-6">
        <p className="text-[#6b7772]">
          Showing <span className="font-semibold text-ink tabular-nums">{shown.length === 0 ? 0 : current * PAGE + 1}</span>–
          <span className="font-semibold text-ink tabular-nums">{Math.min(shown.length, (current + 1) * PAGE)}</span> of{" "}
          <span className="font-semibold text-ink tabular-nums">{shown.length}</span>, most opened first
        </p>
        {pages > 1 ? (
          <nav className="flex items-center gap-1" aria-label="Pages">
            <button
              type="button"
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
              aria-label="Previous page"
              className="inline-flex size-9 items-center justify-center rounded-lg border border-[#e2e8e5] bg-white disabled:opacity-40"
            >
              <ChevronIcon direction="left" className="size-4" />
            </button>
            <span className="px-2 text-[13px] font-semibold tabular-nums">
              {current + 1} / {pages}
            </span>
            <button
              type="button"
              disabled={current >= pages - 1}
              onClick={() => setPage(current + 1)}
              aria-label="Next page"
              className="inline-flex size-9 items-center justify-center rounded-lg border border-[#e2e8e5] bg-white disabled:opacity-40"
            >
              <ChevronIcon className="size-4" />
            </button>
          </nav>
        ) : null}
      </div>
    </Card>
  );
}
