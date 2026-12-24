'use client';

import { FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authService } from '@/services/auth.service';
import { getErrorMessage } from '@/services/api';
import { useAuthStore } from '@/store/auth';

export default function BusinessRegisterPage() {
  const setSession = useAuthStore((state) => state.setSession);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const result = await authService.registerBusiness(form);
      setSession(result.user, result.token);
      toast.success('Business account created');
      window.location.assign('/business/dashboard');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-xl px-4 py-10">
        <Card>
          <CardContent>
            <h1 className="text-2xl font-semibold text-navy">Register your business</h1>
            <p className="mt-2 text-sm text-muted">Business accounts can browse published NGO projects and submit sponsorship offers. WaterWatch does not process payments.</p>
            <form className="mt-6 space-y-3" onSubmit={onSubmit}>
              <div><Label>Business name</Label><Input name="name" required /></div>
              <div><Label>Category</Label><Input name="category" required /></div>
              <div><Label>Contact person</Label><Input name="contactPerson" required /></div>
              <div><Label>Email</Label><Input name="email" type="email" required /></div>
              <div><Label>Phone</Label><Input name="phone" required /></div>
              <div><Label>Website (optional)</Label><Input name="website" /></div>
              <div><Label>Address</Label><Input name="address" required /></div>
              <div><Label>Password</Label><Input name="password" type="password" required /></div>
              <div><Label>Logo</Label><Input name="logo" type="file" accept="image/jpeg,image/png,image/webp" /></div>
              {error ? <p className="text-sm text-red-700">{error}</p> : null}
              <Button>Create business account</Button>
            </form>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
