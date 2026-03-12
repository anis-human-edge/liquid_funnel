import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Liquid - AI-Native Conversion Platform',
  description: 'Replace static funnels with Living Conversion Agents that understand every visitor.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
