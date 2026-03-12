import Link from 'next/link';

export default function JourneysPage() {
  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Journeys</h1>
          <p className="mt-1 text-muted-foreground">
            Create and manage your conversion journeys.
          </p>
        </div>
        <Link
          href="/journeys/new"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          New Journey
        </Link>
      </div>

      {/* Empty state */}
      <div className="mt-12 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border p-12">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <svg
            className="h-8 w-8 text-primary"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
        </div>
        <h3 className="mt-4 text-lg font-medium">No journeys yet</h3>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Describe your product and audience, and Liquid will generate a
          complete conversion journey in under 60 seconds.
        </p>
        <Link
          href="/journeys/new"
          className="mt-6 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Create Your First Journey
        </Link>
      </div>
    </div>
  );
}
