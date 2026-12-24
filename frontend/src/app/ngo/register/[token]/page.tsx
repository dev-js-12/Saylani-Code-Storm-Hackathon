'use client';

import { useParams } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';
import { useAuthStore } from '@/store/auth';
import type { User } from '@/types/api';

export default function NgoRegisterPage() {
  const params = useParams<{ token: string }>();
  const setSession = useAuthStore((state) => state.setSession);
  const [preview, setPreview] = useState<{ organizationName: string; contactEmail: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ngoService
      .previewInvitation(params.token)
      .then(setPreview)
      .catch((err) => setError(getErrorMessage(err)));
  }, [params.token]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const result = await ngoService.register(params.token, form);
      setSession(result.user as User, result.token);
      toast.success('NGO registration completed');
      window.location.assign('/ngo/dashboard');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-xl px-4 py-10">
        <Card>
          <CardContent className="space-y-4">
            <h1 className="text-2xl font-semibold text-navy">NGO invitation registration</h1>
            {error ? <p className="text-sm text-red-700">{error}</p> : null}
            {preview ? <p className="text-sm text-muted">Invitation for {preview.organizationName} ({preview.contactEmail})</p> : null}
            <form className="space-y-3" onSubmit={onSubmit}>
              <div><Label>Contact name</Label><Input name="name" required /></div>
              <div><Label>Login email</Label><Input name="email" type="email" required /></div>
              <div><Label>Password</Label><Input name="password" type="password" required /></div>
              <div><Label>Phone</Label><Input name="phone" /></div>
              <div><Label>Description</Label><Textarea name="description" /></div>
              <div><Label>Mission</Label><Textarea name="mission" /></div>
              <div><Label>Logo</Label><Input name="logo" type="file" accept="image/jpeg,image/png,image/webp" /></div>
              <Button disabled={!preview}>Complete registration</Button>
            </form>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
