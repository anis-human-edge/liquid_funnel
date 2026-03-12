'use client';

import { useState } from 'react';

type Step = 'product' | 'audience' | 'offer' | 'website' | 'generating';

export default function NewJourneyPage() {
  const [step, setStep] = useState<Step>('product');
  const [formData, setFormData] = useState({
    productDescription: '',
    audienceDescription: '',
    offerDescription: '',
    websiteUrl: '',
  });

  const handleNext = () => {
    const steps: Step[] = ['product', 'audience', 'offer', 'website', 'generating'];
    const currentIndex = steps.indexOf(step);
    if (currentIndex < steps.length - 1) {
      setStep(steps[currentIndex + 1]);
    }
  };

  const handleGenerate = async () => {
    setStep('generating');
    // TODO: Call API to create journey and start generation
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Create New Journey</h1>
      <p className="mt-2 text-muted-foreground">
        Tell us about your product and audience. Liquid will generate a complete
        conversion journey in under 60 seconds.
      </p>

      <div className="mt-8">
        {/* Progress indicator */}
        <div className="mb-8 flex gap-2">
          {(['product', 'audience', 'offer', 'website'] as const).map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full ${
                s === step
                  ? 'bg-primary'
                  : ['product', 'audience', 'offer', 'website'].indexOf(s) <
                    ['product', 'audience', 'offer', 'website'].indexOf(step)
                  ? 'bg-primary/40'
                  : 'bg-border'
              }`}
            />
          ))}
        </div>

        {step === 'product' && (
          <PromptStep
            title="Describe your product or service"
            description="What does your product do? Who is it for? What makes it unique?"
            placeholder="e.g., We build AI-powered bookkeeping software that automates financial operations for healthcare companies..."
            value={formData.productDescription}
            onChange={(v) => setFormData({ ...formData, productDescription: v })}
            onNext={handleNext}
          />
        )}

        {step === 'audience' && (
          <PromptStep
            title="Who is your ideal customer?"
            description="Describe your target audience. Be specific about their role, company size, and pain points."
            placeholder="e.g., CFOs and finance directors at mid-market healthcare companies (200-2000 employees) who spend 20+ hours/week on manual bookkeeping..."
            value={formData.audienceDescription}
            onChange={(v) => setFormData({ ...formData, audienceDescription: v })}
            onNext={handleNext}
          />
        )}

        {step === 'offer' && (
          <PromptStep
            title="What's your offer?"
            description="What are you offering visitors? Free trial, demo, audit, checklist, consultation?"
            placeholder="e.g., Free 14-day trial with a personalised ROI analysis showing projected time savings..."
            value={formData.offerDescription}
            onChange={(v) => setFormData({ ...formData, offerDescription: v })}
            onNext={handleNext}
          />
        )}

        {step === 'website' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">
                Paste your website URL (optional)
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                We'll extract your brand colours, fonts, logo, and tone
                automatically.
              </p>
            </div>
            <input
              type="url"
              placeholder="https://yourcompany.com"
              value={formData.websiteUrl}
              onChange={(e) =>
                setFormData({ ...formData, websiteUrl: e.target.value })
              }
              className="w-full rounded-md border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
            <div className="flex gap-3">
              <button
                onClick={handleGenerate}
                className="rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Generate Journey
              </button>
              <button
                onClick={handleGenerate}
                className="rounded-md border border-border px-6 py-2.5 text-sm font-medium hover:bg-secondary"
              >
                Skip & Generate
              </button>
            </div>
          </div>
        )}

        {step === 'generating' && (
          <div className="flex flex-col items-center py-16">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-border border-t-primary" />
            <h2 className="mt-6 text-lg font-semibold">
              Generating your journey...
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              This typically takes less than 60 seconds.
            </p>
            <div className="mt-8 w-full max-w-md space-y-3">
              <ProgressItem label="Analysing your product" done />
              <ProgressItem label="Building audience personas" done />
              <ProgressItem label="Generating landing page content" />
              <ProgressItem label="Configuring lead magnet" pending />
              <ProgressItem label="Setting up objection handlers" pending />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PromptStep({
  title,
  description,
  placeholder,
  value,
  onChange,
  onNext,
}: {
  title: string;
  description: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onNext: () => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <textarea
        rows={4}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
      />
      <button
        onClick={onNext}
        disabled={!value.trim()}
        className="rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        Continue
      </button>
    </div>
  );
}

function ProgressItem({
  label,
  done,
  pending,
}: {
  label: string;
  done?: boolean;
  pending?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      {done ? (
        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100">
          <svg className="h-4 w-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      ) : pending ? (
        <div className="h-6 w-6 rounded-full border-2 border-border" />
      ) : (
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary" />
      )}
      <span className={`text-sm ${pending ? 'text-muted-foreground' : ''}`}>
        {label}
      </span>
    </div>
  );
}
