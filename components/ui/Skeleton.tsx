export function Skeleton({ message = "Preparing your comparison…" }: { message?: string }) {
  return <section aria-busy="true" aria-label={message} className="grid gap-4 rounded-card border border-hairline bg-card p-6" data-testid="layout-skeleton">
    <p className="text-sm text-body" role="status">{message}</p>
    <div className="h-7 w-2/3 rounded-cell bg-panel"/><div className="h-4 w-4/5 rounded-cell bg-raised"/><div className="grid grid-cols-3 gap-3">
      {[0,1,2].map(i => <div key={i} className="h-16 rounded-cell bg-raised"/>)}
    </div>
  </section>;
}
