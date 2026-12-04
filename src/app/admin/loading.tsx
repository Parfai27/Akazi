/** Shown at once when a staff page is opened, while its records load. */
export default function StaffLoading() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <div className="h-9 w-48 animate-pulse rounded-lg bg-line motion-reduce:animate-none" />
      <div className="mt-3 h-4 w-full max-w-xl animate-pulse rounded bg-line/70 motion-reduce:animate-none" />
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-24 animate-pulse rounded-2xl border border-line bg-card motion-reduce:animate-none" />
        ))}
      </div>
      <div className="mt-6 grid gap-2 rounded-2xl border border-line bg-card p-4">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="h-10 animate-pulse rounded-lg bg-wash motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  );
}
