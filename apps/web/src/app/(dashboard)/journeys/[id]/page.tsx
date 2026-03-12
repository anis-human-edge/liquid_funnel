import Link from 'next/link';

export default async function JourneyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <Link href="/journeys" className="text-sm text-muted-foreground hover:text-foreground">
            &larr; Back to Journeys
          </Link>
          <h1 className="mt-2 text-2xl font-bold">Journey Editor</h1>
        </div>
        <div className="flex gap-3">
          <button className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-secondary">
            Preview
          </button>
          <button className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Publish
          </button>
        </div>
      </div>

      {/* Editor tabs */}
      <div className="mt-6 border-b border-border">
        <nav className="flex gap-6">
          <TabButton label="Content" active />
          <TabButton label="Brand Kit" />
          <TabButton label="Lead Magnet" />
          <TabButton label="Objection Handlers" />
          <TabButton label="Segments" />
          <TabButton label="Analytics" />
        </nav>
      </div>

      {/* Content editor */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Slot editor */}
        <div className="space-y-6">
          <SlotEditor slotType="S01" slotName="Hero Headline" content="Automate Your Bookkeeping with AI" />
          <SlotEditor slotType="S02" slotName="Hero Subheadline" content="Save 10+ hours per week on financial operations with intelligent automation" />
          <SlotEditor slotType="S04" slotName="Pain Points" content="Manual data entry errors&#10;Time-consuming reconciliation&#10;Late financial reporting" />
          <SlotEditor slotType="S05" slotName="Solution" content="AI-powered categorization&#10;Real-time reconciliation&#10;Automated compliance checks" />
          <SlotEditor slotType="S09" slotName="Primary CTA" content="Start Free Trial" />
        </div>

        {/* Preview pane */}
        <div className="rounded-lg border border-border bg-muted/30 p-6">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-medium">Preview</span>
            <div className="flex gap-2">
              <button className="rounded-md bg-primary/10 px-3 py-1 text-xs font-medium text-primary">Desktop</button>
              <button className="rounded-md px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-secondary">Tablet</button>
              <button className="rounded-md px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-secondary">Mobile</button>
            </div>
          </div>
          <div className="aspect-[16/10] rounded-md border border-border bg-background p-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold">Automate Your Bookkeeping with AI</h2>
              <p className="mt-3 text-sm text-muted-foreground">Save 10+ hours per week on financial operations with intelligent automation</p>
              <button className="mt-6 rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground">
                Start Free Trial
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TabButton({ label, active }: { label: string; active?: boolean }) {
  return (
    <button
      className={`border-b-2 pb-3 text-sm font-medium ${
        active
          ? 'border-primary text-foreground'
          : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'
      }`}
    >
      {label}
    </button>
  );
}

function SlotEditor({
  slotType,
  slotName,
  content,
}: {
  slotType: string;
  slotName: string;
  content: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-mono text-muted-foreground">{slotType}</span>
          <h3 className="text-sm font-medium">{slotName}</h3>
        </div>
        <button className="rounded-md border border-border px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-secondary">
          Regenerate
        </button>
      </div>
      <textarea
        defaultValue={content}
        rows={2}
        className="mt-3 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
      />
    </div>
  );
}
