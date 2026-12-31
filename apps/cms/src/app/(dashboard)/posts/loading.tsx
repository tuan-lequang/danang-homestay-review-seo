export default function PostsLoading() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="h-6 w-32 animate-pulse rounded-md bg-cms-surface-hover" />
          <div className="h-3.5 w-64 animate-pulse rounded bg-cms-surface-hover" />
        </div>
        <div className="h-8 w-28 animate-pulse rounded-md bg-cms-surface-hover" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-cms-border py-2.5">
        <div className="flex gap-1.5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-7 w-20 animate-pulse rounded-md bg-cms-surface-hover" />
          ))}
        </div>
        <div className="flex gap-2">
          <div className="h-8 w-52 animate-pulse rounded-md bg-cms-surface-hover" />
          <div className="h-8 w-40 animate-pulse rounded-md bg-cms-surface-hover" />
        </div>
      </div>
      <div className="divide-y divide-cms-border rounded-lg border border-cms-border bg-cms-surface">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="flex items-center gap-3 px-4 py-3">
            <div className="h-8 w-12 shrink-0 animate-pulse rounded-md bg-cms-surface-hover" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-2/3 animate-pulse rounded bg-cms-surface-hover" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-cms-surface-hover" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
