export default function PostsLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-48 animate-pulse rounded-lg bg-cms-surface-subtle" />
          <div className="h-4 w-72 animate-pulse rounded bg-cms-surface-subtle" />
        </div>
        <div className="h-10 w-32 animate-pulse rounded-xl bg-cms-surface-subtle" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-20 animate-pulse rounded-2xl border border-cms-border bg-cms-surface"
          />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-2xl border border-cms-border bg-cms-surface" />
    </div>
  );
}
