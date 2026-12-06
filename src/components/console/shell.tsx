"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { logout } from "@/app/admin/actions";
import { LogoMark } from "@/components/logo";
import {
  ArrowUpRightIcon,
  BellIcon,
  BriefcaseIcon,
  CloseIcon,
  GlobeIcon,
  GridIcon,
  HashIcon,
  LogoutIcon,
  MailIcon,
  MenuIcon,
  ReportIcon,
  SearchIcon,
} from "@/components/console/icons";

export type ShellCounts = { newOpenings: number; signups: number; openRoles: number; mailReady: boolean };

const NAV = [
  { href: "/admin", label: "Overview", icon: GridIcon, exact: true, group: "Insights" },
  { href: "/admin/numbers", label: "Numbers", icon: HashIcon, group: "Insights" },
  { href: "/admin/openings", label: "Openings", icon: BriefcaseIcon, badge: "newOpenings", group: "Insights" },
  { href: "/admin/report", label: "Reports", icon: ReportIcon, group: "Insights" },
  { href: "/admin/alerts", label: "Alerts", icon: BellIcon, badge: "signups", group: "People" },
  { href: "/admin/mail", label: "Mail", icon: MailIcon, group: "People" },
  { href: "/admin/sources", label: "Sources", icon: GlobeIcon, group: "Data" },
] as const;

const GROUPS = ["Insights", "People", "Data"] as const;

function isActive(path: string, item: (typeof NAV)[number]) {
  return "exact" in item && item.exact ? path === item.href : path.startsWith(item.href);
}

function Sidebar({ counts, onNavigate }: { counts: ShellCounts; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <div className="flex min-h-full flex-col">
      <Link href="/admin" onClick={onNavigate} className="flex items-center gap-3 rounded-2xl px-2 py-1.5">
        <LogoMark className="size-9" />
        <span className="min-w-0">
          <span className="block text-[17px] leading-tight font-extrabold tracking-[-0.03em] text-white">Akazi</span>
          <span className="block text-[11px] font-semibold tracking-[0.12em] text-[#8fb5a6] uppercase">Staff console</span>
        </span>
      </Link>

      <nav className="mt-8 grid gap-6" aria-label="Staff">
        {GROUPS.map((group) => (
          <div key={group}>
            <p className="px-3 text-[11px] font-semibold tracking-[0.14em] text-[#6f8f83] uppercase">{group}</p>
            <ul className="mt-2 grid gap-1">
              {NAV.filter((item) => item.group === group).map((item) => {
                const active = isActive(path, item);
                const Icon = item.icon;
                const badge = "badge" in item ? counts[item.badge] : 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`group flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold ${
                        active
                          ? "bg-white text-[#0f2a22] shadow-[0_8px_20px_-10px_rgba(0,0,0,0.6)]"
                          : "text-[#c3d6ce] hover:bg-white/[0.07] hover:text-white"
                      }`}
                    >
                      <Icon className={`size-[18px] shrink-0 ${active ? "text-forest" : "text-[#8fb5a6] group-hover:text-white"}`} />
                      <span className="flex-1">{item.label}</span>
                      {badge > 0 ? (
                        <span
                          className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold tabular-nums ${
                            active ? "bg-[#e5f5ee] text-forest" : "bg-[#f5b942] text-[#3b2a05]"
                          }`}
                        >
                          {badge > 99 ? "99+" : badge}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-auto grid gap-3 pt-8">
        <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4">
          <p className="text-[11px] font-semibold tracking-[0.12em] text-[#8fb5a6] uppercase">Board status</p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-white tabular-nums">{counts.openRoles}</p>
          <p className="text-xs text-[#a9c3b9]">open roles listed</p>
          <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#c3d6ce]">
            <span className={`size-2 rounded-full ${counts.mailReady ? "bg-[#4ade80]" : "bg-[#f5b942]"}`} />
            {counts.mailReady ? "Alert email is sending" : "Alert email is queued"}
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl px-2 py-1">
          <span className="inline-flex size-9 items-center justify-center rounded-full bg-[#1e6b58] text-xs font-bold text-white">ST</span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-white">Staff</span>
            <span className="block truncate text-xs text-[#8fb5a6]">akazi.co.rw</span>
          </span>
          <form action={logout}>
            <button
              type="submit"
              aria-label="Log out"
              title="Log out"
              className="inline-flex size-9 items-center justify-center rounded-xl text-[#a9c3b9] hover:bg-white/10 hover:text-white"
            >
              <LogoutIcon className="size-[18px]" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function pageTitle(path: string) {
  if (path === "/admin") return "Overview";
  if (path.startsWith("/admin/alerts/")) return "Signup";
  return NAV.find((item) => item.href !== "/admin" && path.startsWith(item.href))?.label ?? "Staff";
}

export function ConsoleShell({ counts, today, children }: { counts: ShellCounts; today: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function search(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `/admin/openings?q=${encodeURIComponent(q)}` : "/admin/openings");
  }

  return (
    <div className="min-h-screen bg-[#f3f6f4] text-ink lg:pl-[272px] print:!bg-white print:!pl-0">
      <aside className="staff-chrome fixed inset-y-0 left-0 z-40 hidden w-[272px] bg-[#0d221c] bg-[radial-gradient(120%_60%_at_0%_0%,rgba(95,191,153,0.18),transparent_60%)] [scrollbar-color:rgba(255,255,255,0.18)_transparent] [scrollbar-width:thin] px-4 py-6 lg:block lg:overflow-y-auto lg:overscroll-contain">
        <Sidebar counts={counts} />
      </aside>

      {open ? (
        <div className="staff-chrome fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Staff menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-[#0d221c]/50 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[86%] max-w-[300px] overflow-y-auto overscroll-contain bg-[#0d221c] px-4 py-6">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="absolute top-5 right-4 inline-flex size-9 items-center justify-center rounded-xl text-[#a9c3b9] hover:bg-white/10 hover:text-white"
            >
              <CloseIcon className="size-5" />
            </button>
            <Sidebar counts={counts} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      ) : null}

      <header className="staff-chrome sticky top-0 z-30 border-b border-[#e6ece9] bg-[#f3f6f4]/85 backdrop-blur-md">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#e2e8e5] bg-white text-ink lg:hidden"
          >
            <MenuIcon className="size-5" />
          </button>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold text-ink">{pageTitle(path)}</p>
            <p className="hidden truncate text-xs text-[#7b8782] sm:block">{today}</p>
          </div>
          <form onSubmit={search} role="search" className="ml-auto hidden w-full max-w-sm md:block">
            <label className="relative block">
              <span className="sr-only">Search openings</span>
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#8a9690]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search roles or employers…"
                autoComplete="off"
                className="h-10 w-full rounded-xl border border-[#e2e8e5] bg-white pr-3 pl-10 text-sm outline-none placeholder:text-[#9aa5a0] focus-visible:border-forest focus-visible:ring-4 focus-visible:ring-forest/12"
              />
            </label>
          </form>
          <Link
            href="/"
            target="_blank"
            className="ml-auto inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#e2e8e5] bg-white px-3 text-sm font-semibold text-ink hover:border-forest/40 md:ml-0"
          >
            <span className="hidden sm:inline">View site</span>
            <ArrowUpRightIcon className="size-4" />
            <span className="sr-only">(opens in a new tab)</span>
          </Link>
        </div>
      </header>

      <main className="px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mx-auto w-full max-w-[1320px]">{children}</div>
      </main>
    </div>
  );
}
