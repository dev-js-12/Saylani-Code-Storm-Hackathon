import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PriorityBadge } from '@/components/ui/badge';
import { CATEGORY_LABELS } from '@/lib/constants';
import type { AIAnalysis } from '@/types/api';

export function AnalysisCard({ analysis }: { analysis?: AIAnalysis | null }) {
  if (!analysis) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>AI analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted">No AI analysis is available for this report.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI analysis (suggestion only)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="rounded-lg bg-sky-50 px-3 py-2 text-sky-900">
          These results are suggestions for human review. They are not a final operational decision.
        </p>
        {analysis.fallbackUsed ? (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
            The AI provider was unavailable or returned an unusable result. A fallback suggestion was stored and still requires review.
            {analysis.errorMessage ? ` (${analysis.errorMessage})` : ''}
          </p>
        ) : null}
        <p>
          <span className="font-medium text-navy">Suggested category: </span>
          {analysis.suggestedCategory ? CATEGORY_LABELS[analysis.suggestedCategory] : '—'}
        </p>
        <p>
          <span className="font-medium text-navy">Summary: </span>
          {analysis.summary || '—'}
        </p>
        <div className="flex items-center gap-2">
          <span className="font-medium text-navy">Suggested priority:</span>
          {analysis.suggestedPriority ? <PriorityBadge priority={analysis.suggestedPriority} /> : '—'}
        </div>
        <p>
          <span className="font-medium text-navy">Confidence helper: </span>
          {typeof analysis.confidence === 'number' ? analysis.confidence.toFixed(2) : '—'}
          <span className="text-muted"> (uncalibrated, not a verified probability)</span>
        </p>
        {analysis.duplicateCandidates?.length ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="font-medium text-amber-900">Possible duplicate reports</p>
            <ul className="mt-2 space-y-1 text-amber-900">
              {analysis.duplicateCandidates.map((item) => (
                <li key={item.referenceCode}>
                  {item.referenceCode} · {item.distanceMeters}m · {item.reason}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
