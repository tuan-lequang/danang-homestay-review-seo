export default function EditPostLoading() {
  return (
    <div className="space-y-6">
      <div className="h-14 animate-pulse rounded-xl bg-cms-surface-subtle" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <div className="h-44 animate-pulse rounded-2xl border border-cms-border bg-cms-surface" />
          <div className="h-48 animate-pulse rounded-2xl border border-cms-border bg-cms-surface" />
          <div className="h-96 animate-pulse rounded-2xl border border-cms-border bg-cms-surface" />
        </div>
        <div className="space-y-5 xl:col-span-4">
          <div className="h-64 animate-pulse rounded-2xl border border-cms-border bg-cms-surface" />
          <div className="h-96 animate-pulse rounded-2xl border border-cms-border bg-cms-surface" />
        </div>
      </div>
    </div>
  );
}
