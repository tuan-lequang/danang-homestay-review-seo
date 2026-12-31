export default function EditPostLoading() {
  return (
    <div className="space-y-5">
      <div className="h-11 animate-pulse rounded-md bg-cms-surface-hover" />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <div className="h-40 animate-pulse rounded-lg border border-cms-border bg-cms-surface" />
          <div className="h-40 animate-pulse rounded-lg border border-cms-border bg-cms-surface" />
          <div className="h-96 animate-pulse rounded-lg border border-cms-border bg-cms-surface" />
        </div>
        <div className="space-y-5 xl:col-span-4">
          <div className="h-60 animate-pulse rounded-lg border border-cms-border bg-cms-surface" />
          <div className="h-96 animate-pulse rounded-lg border border-cms-border bg-cms-surface" />
        </div>
      </div>
    </div>
  );
}
