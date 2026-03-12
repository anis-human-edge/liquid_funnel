import Link from 'next/link';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-muted/50">
        <div className="flex h-16 items-center gap-2 border-b border-border px-6">
          <div className="h-7 w-7 rounded-md bg-primary" />
          <span className="text-lg font-bold">Liquid</span>
        </div>
        <nav className="flex flex-col gap-1 p-4">
          <SidebarLink href="/dashboard" label="Dashboard" />
          <SidebarLink href="/journeys" label="Journeys" />
          <SidebarLink href="/leads" label="Leads" />
          <SidebarLink href="/content-library" label="Content Library" />
          <SidebarLink href="/brand-kit" label="Brand Kit" />
          <SidebarLink href="/settings" label="Settings" />
        </nav>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border px-8">
          <div />
          <div className="flex items-center gap-4">
            <div className="h-8 w-8 rounded-full bg-secondary" />
          </div>
        </header>
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}

function SidebarLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
    >
      {label}
    </Link>
  );
}
