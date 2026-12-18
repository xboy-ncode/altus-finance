export default function DashboardLoading() {
  return (
    <div className="space-y-6 p-4 md:p-6 animate-pulse" aria-busy="true" aria-label="Cargando panel">
      {/* Header placeholder */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-lg bg-muted" />
          <div className="h-4 w-72 max-w-full rounded-md bg-muted/70" />
        </div>
        <div className="h-9 w-32 rounded-md bg-muted" />
      </div>

      {/* 4 KPI cards placeholder */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-border bg-card p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-24 rounded bg-muted" />
              <div className="h-8 w-8 rounded-lg bg-muted/70" />
            </div>
            <div className="h-7 w-32 rounded bg-muted" />
            <div className="h-3 w-20 rounded bg-muted/60" />
          </div>
        ))}
      </div>

      {/* 2 main panels placeholder */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="h-5 w-40 rounded bg-muted" />
          <div className="h-64 w-full rounded-lg bg-muted/60" />
        </div>
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="h-5 w-36 rounded bg-muted" />
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-3">
                <div className="h-9 w-9 shrink-0 rounded-full bg-muted/70" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-3/4 rounded bg-muted" />
                  <div className="h-3 w-1/2 rounded bg-muted/60" />
                </div>
                <div className="h-4 w-16 rounded bg-muted" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
