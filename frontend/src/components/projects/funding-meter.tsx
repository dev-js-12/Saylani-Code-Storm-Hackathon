export function FundingMeter({
  budgetPkr,
  raisedPkr,
  remainingPkr,
  fundedPercent,
}: {
  budgetPkr: number;
  raisedPkr: number;
  remainingPkr: number;
  fundedPercent: number;
}) {
  const complete = remainingPkr <= 0 || fundedPercent >= 100;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <span>Required fund: {budgetPkr.toLocaleString()} PKR</span>
        <span>Current fund: {raisedPkr.toLocaleString()} PKR</span>
        <span>{complete ? 'Complete fund reached' : `Remaining fund: ${remainingPkr.toLocaleString()} PKR`}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-teal" style={{ width: `${Math.min(100, Math.max(0, fundedPercent))}%` }} />
      </div>
      <p className="text-xs font-medium text-navy">{Math.min(100, fundedPercent)}% funded</p>
    </div>
  );
}

export function projectFunding(item: Record<string, unknown>) {
  const funding = (item.funding || {}) as Record<string, number>;
  const budgetPkr = Number(item.budgetPkr || 0);
  const raisedPkr = Number(funding.raised ?? funding.receivedVerified ?? 0);
  const remainingPkr = Number(item.remainingBudget ?? Math.max(0, budgetPkr - raisedPkr));
  const fundedPercent = Number(item.fundedPercent ?? (budgetPkr > 0 ? Math.round((raisedPkr / budgetPkr) * 100) : 0));
  return { budgetPkr, raisedPkr, remainingPkr, fundedPercent };
}
