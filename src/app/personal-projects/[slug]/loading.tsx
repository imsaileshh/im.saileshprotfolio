export default function Loading() {
  return (
    <div className="min-h-screen px-5 sm:px-6 md:px-10 lg:px-16 py-10 md:py-16">
      <div className="max-w-5xl mx-auto w-full animate-pulse flex flex-col gap-8 sm:gap-10">
        <div className="h-9 w-28 rounded-full bg-[var(--card)] dark:bg-[var(--skeleton)] border border-[var(--skeleton-border)]" />

        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <div className="h-4 w-28 rounded bg-[var(--skeleton)]" />
            <div className="h-4 w-12 rounded bg-[var(--skeleton)]" />
          </div>
          <div className="h-10 sm:h-14 w-3/4 max-w-2xl rounded-2xl bg-[var(--skeleton-strong)]" />
        </div>

        <div className="w-full aspect-[16/10] rounded-2xl bg-[var(--card)] dark:bg-[var(--skeleton)] border border-[var(--skeleton-border)]" />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pt-4">
          <div className="md:col-span-8 flex flex-col gap-4">
            <div className="h-5 w-32 rounded bg-[var(--skeleton-strong)]" />
            <div className="h-4 w-full rounded bg-[var(--skeleton)]" />
            <div className="h-4 w-full rounded bg-[var(--skeleton)]" />
            <div className="h-4 w-4/5 rounded bg-[var(--skeleton)]" />
          </div>
          <div className="md:col-span-4 flex flex-col gap-4">
            <div className="h-5 w-24 rounded bg-[var(--skeleton-strong)]" />
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-7 w-20 rounded-lg bg-[var(--card)] dark:bg-[var(--skeleton)] border border-[var(--skeleton-border)]" />
              ))}
            </div>
            <div className="h-11 w-full rounded-xl bg-[var(--skeleton-strong)] mt-2" />
          </div>
        </div>
      </div>
    </div>
  );
}
