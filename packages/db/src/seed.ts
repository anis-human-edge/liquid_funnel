import { db } from './client';
import { creators, journeys, segments, slotContents, contentLibrary } from './schema';

async function seed() {
  console.log('Seeding database...');

  // Create test creator
  const [creator] = await db.insert(creators).values({
    email: 'sarah@example.com',
    name: 'Sarah Chen',
    organization: 'Acme SaaS',
    subscriptionTier: 'growth',
  }).returning();

  console.log('Created creator:', creator.id);

  // Create test journey
  const [journey] = await db.insert(journeys).values({
    creatorId: creator.id,
    name: 'AI Bookkeeping for Healthcare',
    slug: 'ai-bookkeeping-healthcare',
    status: 'draft',
    brandKit: {
      primaryColor: '#2563EB',
      secondaryColor: '#F8FAFC',
      headingFont: 'Inter',
      bodyFont: 'Inter',
      tone: 'professional',
      complianceRules: [],
    },
  }).returning();

  console.log('Created journey:', journey.id);

  // Create segments
  const [defaultSegment] = await db.insert(segments).values({
    journeyId: journey.id,
    name: 'Default',
    utmRules: {},
    isDefault: true,
    priority: 0,
  }).returning();

  const [healthcareSegment] = await db.insert(segments).values({
    journeyId: journey.id,
    name: 'Healthcare Executives',
    utmRules: { utm_segment: 'healthcare' },
    isDefault: false,
    priority: 1,
  }).returning();

  console.log('Created segments:', defaultSegment.id, healthcareSegment.id);

  // Create slot contents for default segment
  const defaultSlots = [
    { slotType: 'S01', content: { text: 'Automate Your Bookkeeping with AI' } },
    { slotType: 'S02', content: { text: 'Save 10+ hours per week on financial operations with intelligent automation' } },
    { slotType: 'S04', content: { text: 'Manual data entry errors\nTime-consuming reconciliation\nLate financial reporting\nCompliance risks' } },
    { slotType: 'S05', content: { text: 'AI-powered categorization\nReal-time reconciliation\nAutomated compliance checks\nInstant financial reports' } },
    { slotType: 'S09', content: { text: 'Start Free Trial', config: { destination: '/signup' } } },
  ];

  for (const slot of defaultSlots) {
    await db.insert(slotContents).values({
      journeyId: journey.id,
      segmentId: defaultSegment.id,
      ...slot,
    });
  }

  // Add content library entries
  const libraryEntries = [
    { category: 'product_fact' as const, content: 'AI-powered bookkeeping platform that automates financial operations for businesses.' },
    { category: 'product_fact' as const, content: 'Integrates with QuickBooks, Xero, and 50+ banking institutions.' },
    { category: 'claim' as const, content: 'Saves an average of 10 hours per week on bookkeeping tasks.' },
    { category: 'claim' as const, content: 'Used by 500+ companies across healthcare and professional services.' },
    { category: 'pricing' as const, content: 'Starter: $49/month, Growth: $149/month, Enterprise: Custom pricing.' },
    { category: 'testimonial' as const, content: '"Reduced our month-end close from 5 days to 1 day." — CFO, MedTech Corp' },
    { category: 'objection_response' as const, content: 'Price concern: The platform typically saves 40+ hours per month. At an average bookkeeper rate of $25/hour, that is $1,000+ in savings — far exceeding the subscription cost.' },
  ];

  for (const entry of libraryEntries) {
    await db.insert(contentLibrary).values({
      journeyId: journey.id,
      ...entry,
    });
  }

  console.log('Seed complete!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
