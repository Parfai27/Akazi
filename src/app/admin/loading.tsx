/** Shown at once when a staff page is opened, while its records load. */
export default function StaffLoading() {
  const block = "animate-pulse rounded-[20px] border border-[#e6ece9] bg-white motion-reduce:animate-none";
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="grid gap-6">
      <span className="sr-only">Loading…</span>
      <div>
        <div className="h-3 w-20 animate-pulse rounded bg-[#dfe7e3] motion-reduce:animate-none" />
        <div className="mt-3 h-8 w-64 animate-pulse rounded-lg bg-[#dfe7e3] motion-reduce:animate-none" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className={`${block} h-32`} />
        ))}
      </div>
      <div className={`${block} h-96`} />
    </div>
  );
}
