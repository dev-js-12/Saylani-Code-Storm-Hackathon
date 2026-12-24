'use client';

import { FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/shared/page-header';
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';

export default function InviteNgoPage() {
  const [inviteUrl, setInviteUrl] = useState('');

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const result = await ngoService.createInvitation({
        organizationName: String(form.get('organizationName') || ''),
        contactEmail: String(form.get('contactEmail') || ''),
        expiresInDays: Number(form.get('expiresInDays') || 7),
      });
      const invitePath = new URL(result.inviteUrl, window.location.origin).pathname;
      setInviteUrl(`${window.location.origin}${invitePath}`);
      toast.success('Invitation created');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Invite an NGO" description="Invitation links are single-use, hashed on the server, and expire automatically." />
      <Card>
        <CardContent>
          <form className="space-y-3" onSubmit={onSubmit}>
            <div><Label>Organization name</Label><Input name="organizationName" required /></div>
            <div><Label>Contact email</Label><Input name="contactEmail" type="email" required /></div>
            <div><Label>Expires in days</Label><Input name="expiresInDays" type="number" defaultValue={7} min={1} max={30} /></div>
            <Button>Create invitation</Button>
          </form>
          {inviteUrl ? (
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">
              <p className="font-medium text-navy">Invitation link</p>
              <p className="break-all text-muted">{inviteUrl}</p>
              <Button className="mt-2" size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(inviteUrl)}>Copy link</Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
