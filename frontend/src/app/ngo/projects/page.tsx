'use client';

import { FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import { CATEGORIES, CATEGORY_LABELS, KARACHI_AREAS } from '@/lib/constants';
import { FundingMeter, projectFunding } from '@/components/projects/funding-meter';
import { ngoProjectService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function NgoProjectsPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    try { setItems(await ngoProjectService.projects()); } catch (err) { setError(getErrorMessage(err)); } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const area = KARACHI_AREAS.find((item) => item.name === String(form.get('locationName'))) || KARACHI_AREAS[0];
    form.set('latitude', String(area.latitude));
    form.set('longitude', String(area.longitude));
    form.set('serviceArea', String(form.get('locationName')));
    try {
      await ngoProjectService.create(form);
      toast.success('Draft project created');
      event.currentTarget.reset();
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  if (error) return <ErrorState message={error} onRetry={load} />;
  return (
    <div className="space-y-6">
      <PageHeader title="NGO projects" description="Create a draft, then submit it for administrator approval before it appears publicly." />
      <Card><CardContent>
        <form className="grid gap-3 md:grid-cols-2" onSubmit={onSubmit}>
          <Input name="title" placeholder="Project title" required />
          <Select name="category" defaultValue="BLOCKED_DRAIN">{CATEGORIES.map((item) => <option key={item} value={item}>{CATEGORY_LABELS[item]}</option>)}</Select>
          <Select name="locationName">{KARACHI_AREAS.filter((item) => item.name !== 'Karachi').map((item) => <option key={item.name}>{item.name}</option>)}</Select>
          <Input name="budgetPkr" type="number" placeholder="Proposed budget PKR" required />
          <Input name="durationDays" type="number" placeholder="Duration in days" defaultValue="45" required />
          <Input name="timeline" placeholder="Timeline" defaultValue="6 weeks" required />
          <Textarea name="description" placeholder="Project description" className="md:col-span-2" required />
          <Textarea name="problem" placeholder="Problem description" className="md:col-span-2" required />
          <Textarea name="solution" placeholder="Proposed solution" className="md:col-span-2" required />
          <Textarea name="expectedImpact" placeholder="Expected impact" className="md:col-span-2" required />
          <Input name="image" type="file" accept="image/jpeg,image/png,image/webp" />
          <Button>Create draft</Button>
        </form>
      </CardContent></Card>
      {loading ? <LoadingState /> : null}
      {items.map((item) => (
        <Card key={String(item.id)}>
          <CardContent className="space-y-2">
            <p className="font-semibold text-navy">{String(item.title)}</p>
            <p className="text-sm text-muted">{String(item.locationName)} · {String(item.status)}</p>
            <FundingMeter {...projectFunding(item)} />
            {item.status === 'DRAFT' || item.status === 'REJECTED' ? (
              <Button size="sm" onClick={async () => { try { await ngoProjectService.submit(String(item.id)); toast.success('Submitted for admin review'); await load(); } catch (err) { toast.error(getErrorMessage(err)); } }}>Submit for approval</Button>
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
