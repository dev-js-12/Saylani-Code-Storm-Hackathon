'use client';

import { FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PageHeader } from '@/components/shared/page-header';
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';

export default function NgoBankDetailsPage() {
  const [donation, setDonation] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    ngoService.donation().then(setDonation).catch(() => setDonation(null));
  }, []);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await ngoService.saveDonation({
        bankName: String(form.get('bankName') || ''),
        accountTitle: String(form.get('accountTitle') || ''),
        accountNumber: String(form.get('accountNumber') || ''),
        iban: String(form.get('iban') || '') || undefined,
        instructions: String(form.get('instructions') || '') || undefined,
      });
      toast.success('Donation details submitted for admin review');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Donation details" description="Only verified organizations can publish bank details. WaterWatch does not process payments." />
      <Card>
        <CardContent>
          <form className="space-y-3" onSubmit={onSubmit}>
            <div><Label>Bank name</Label><Input name="bankName" defaultValue={String(donation?.bankName || '')} required /></div>
            <div><Label>Account title</Label><Input name="accountTitle" defaultValue={String(donation?.accountTitle || '')} required /></div>
            <div><Label>Account number</Label><Input name="accountNumber" defaultValue={String(donation?.accountNumber || '')} required /></div>
            <div><Label>IBAN</Label><Input name="iban" defaultValue={String(donation?.iban || '')} /></div>
            <div><Label>Instructions</Label><Textarea name="instructions" defaultValue={String(donation?.instructions || '')} /></div>
            <p className="text-xs text-muted">Review status: {String(donation?.reviewStatus || 'Not submitted')}</p>
            <Button>Submit for review</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
