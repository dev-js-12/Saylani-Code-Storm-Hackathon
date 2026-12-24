import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-semibold text-navy">About WaterWatch AI</h1>
        <p className="mt-4 text-sm leading-7 text-muted">
          WaterWatch AI is a civic platform for Karachi water and rain intelligence. Residents can explore public reports, view rainfall context, request tanker support from verified providers, and follow NGO projects.
        </p>
        <p className="mt-4 text-sm leading-7 text-muted">
          AI suggestions help administrators review reports. They do not replace human decisions. Route warnings use available reports and never claim a street is guaranteed flood-safe.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
