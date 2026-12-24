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

export default function TankerRegisterPage() {
  const setSession = useAuthStore((state) => state.setSession);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const result = await authService.registerTanker(form);
      setSession(result.user, result.token);
      toast.success('Application submitted for admin review');
      window.location.assign('/tanker/dashboard');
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
            <h1 className="text-2xl font-semibold text-navy">Apply as a tanker provider</h1>
            <p className="mt-2 text-sm text-muted">Providers appear publicly only after administrator verification. Live GPS tracking is not part of this release.</p>
            <form className="mt-6 space-y-3" onSubmit={onSubmit}>
              <div><Label>Provider name</Label><Input name="name" required /></div>
              <div><Label>Contact person</Label><Input name="contactPerson" required /></div>
              <div><Label>Email</Label><Input name="email" type="email" required /></div>
              <div><Label>Phone</Label><Input name="phone" required /></div>
              <div><Label>Password</Label><Input name="password" type="password" required /></div>
              <div><Label>Address</Label><Input name="address" required /></div>
              <div><Label>Vehicle registration</Label><Input name="registrationNumber" required /></div>
              <div><Label>Capacity in gallons</Label><Input name="capacityGallons" type="number" required /></div>
              <div><Label>Driver name</Label><Input name="driverName" required /></div>
              <div><Label>Driver phone</Label><Input name="driverPhone" /></div>
              <div><Label>Water source</Label><Input name="waterSource" required /></div>
              <div><Label>Service areas (comma separated)</Label><Input name="serviceAreas" required /></div>
              <div><Label>Rate per delivery</Label><Input name="ratePerDelivery" type="number" required /></div>
              <div><Label>Vehicle image</Label><Input name="vehicle" type="file" accept="image/jpeg,image/png,image/webp" /></div>
              <div><Label>Supporting document image</Label><Input name="document" type="file" accept="image/jpeg,image/png,image/webp" /></div>
              {error ? <p className="text-sm text-red-700">{error}</p> : null}
              <Button>Submit application</Button>
            </form>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
