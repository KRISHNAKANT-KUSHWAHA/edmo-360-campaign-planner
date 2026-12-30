"use client";

export function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading campaign dashboard"
      className="space-y-6 animate-pulse motion-reduce:animate-none"
    >
      {/* Header skeleton */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-slate-200" />
          <div className="h-8 w-64 rounded-lg bg-slate-200" />
          <div className="h-4 w-80 max-w-full rounded bg-slate-100" />
        </div>
        <div className="h-10 w-36 rounded-lg bg-slate-200" />
      </div>

      {/* Stat cards skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-28 rounded bg-slate-200" />
              <div className="h-8 w-8 rounded-lg bg-slate-100" />
            </div>
            <div className="mt-4 h-8 w-24 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-36 rounded bg-slate-100" />
          </div>
        ))}
      </div>

      {/* Chart + table skeleton */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-4">
          <div className="h-4 w-36 rounded bg-slate-200" />
          <div className="mx-auto my-8 h-48 w-48 rounded-full border-[22px] border-slate-100" />
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-7 rounded-lg bg-slate-100" />
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-8">
          <div className="mb-5 flex flex-wrap justify-between gap-3">
            <div className="h-8 w-56 rounded-lg bg-slate-100" />
            <div className="h-8 w-64 rounded-lg bg-slate-100" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 rounded-lg bg-slate-100" />
            ))}
          </div>
        </div>
      </div>

      <span className="sr-only">Loading dashboard data...</span>
    </div>
  );
}

export default DashboardSkeleton;
