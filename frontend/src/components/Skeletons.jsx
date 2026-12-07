export function DashboardSkeleton() {
  return (
    <main className="max-w-7xl mx-auto px-6 lg:px-8 pt-10 space-y-10">
      <div className="glass-card p-10 flex flex-col md:flex-row justify-between gap-6">
        <div className="space-y-3 flex-1">
          <div className="skeleton h-4 w-40" />
          <div className="skeleton h-10 w-72" />
          <div className="skeleton h-4 w-96 max-w-full" />
        </div>
        <div className="flex gap-3">
          <div className="skeleton h-12 w-32" />
          <div className="skeleton h-12 w-32" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass-card p-6 space-y-3">
            <div className="skeleton h-4 w-28" />
            <div className="skeleton h-8 w-36" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-card p-8 h-80 flex flex-col justify-between">
          <div className="skeleton h-6 w-48" />
          <div className="skeleton h-56 w-full" />
        </div>
        <div className="glass-card p-8 h-80 flex flex-col justify-between">
          <div className="skeleton h-6 w-48" />
          <div className="skeleton h-56 w-full" />
        </div>
      </div>
    </main>
  );
}

export function ListSkeleton({ cards = 4 }) {
  return (
    <main className="max-w-7xl mx-auto px-6 lg:px-8 pt-10 space-y-6">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <div className="skeleton h-9 w-56" />
          <div className="skeleton h-4 w-72" />
        </div>
        <div className="skeleton h-11 w-36" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Array.from({ length: cards }).map((_, idx) => (
          <div key={idx} className="glass-card p-6 space-y-4">
            <div className="flex justify-between">
              <div className="skeleton h-5 w-32" />
              <div className="skeleton h-5 w-20" />
            </div>
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-4 w-40" />
          </div>
        ))}
      </div>
    </main>
  );
}
