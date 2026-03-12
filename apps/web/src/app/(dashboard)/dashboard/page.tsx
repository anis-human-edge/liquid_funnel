export default function DashboardPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="mt-2 text-muted-foreground">
        Welcome to Liquid. Your AI-powered conversion platform.
      </p>

      {/* Metrics overview */}
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Active Journeys" value="0" />
        <MetricCard title="Total Visitors" value="0" />
        <MetricCard title="Leads Captured" value="0" />
        <MetricCard title="Conversion Rate" value="0%" />
      </div>

      {/* Co-Pilot */}
      <div className="mt-8">
        <h2 className="text-lg font-semibold">AI Co-Pilot</h2>
        <div className="mt-4 rounded-lg border border-border bg-card p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <div className="h-5 w-5 rounded-full bg-primary" />
            </div>
            <input
              type="text"
              placeholder="Ask anything about your funnel performance..."
              className="flex-1 rounded-md border border-border bg-background px-4 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <p className="text-sm text-muted-foreground">{title}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </div>
  );
}
