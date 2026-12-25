'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authService } from '@/services/auth.service';
import { getErrorMessage } from '@/services/api';
import { useAuthStore } from '@/store/auth';

export default function BusinessRegisterPage() {
  const setSession = useAuthStore((state) => state.setSession);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setError(null);
    try {
      const result = await authService.registerBusiness(form);
      setSession(result.user, result.token);
      toast.success('Business account created');
      window.location.assign('/business/dashboard');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Business signup"
      title="Register a business and support local water projects."
      description="Business accounts can browse published NGO projects and submit sponsorship offers. WaterWatch records offers and does not process payments."
    >
      <div className="w-full max-w-[560px] rounded-[28px] border border-white bg-white p-6 shadow-[0_24px_70px_rgba(11,31,58,0.12)] sm:p-8">
        <p className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-water lg:block">Business account</p>
        <h1 className="mt-2 text-3xl font-semibold text-navy">Register your business</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Add your organization details to browse published NGO projects and submit sponsorship offers.
        </p>
        <form className="mt-7 grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
          <div className="sm:col-span-2">
            <Label htmlFor="name">Business name</Label>
            <Input id="name" name="name" required className="h-11" />
          </div>
          <div>
            <Label htmlFor="category">Category</Label>
            <Input id="category" name="category" required className="h-11" />
          </div>
          <div>
            <Label htmlFor="contactPerson">Contact person</Label>
            <Input id="contactPerson" name="contactPerson" required className="h-11" />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required className="h-11" />
          </div>
          <div>
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" name="phone" required className="h-11" />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="website">Website (optional)</Label>
            <Input id="website" name="website" className="h-11" />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="address">Address</Label>
            <Input id="address" name="address" required className="h-11" />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" required className="h-11" />
          </div>
          <div>
            <Label htmlFor="logo">Logo</Label>
            <Input id="logo" name="logo" type="file" accept="image/jpeg,image/png,image/webp" className="h-11 py-2" />
          </div>
          {error ? <p className="sm:col-span-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
          <div className="sm:col-span-2">
            <Button className="h-11 w-full" disabled={submitting}>
              {submitting ? 'Creating account…' : 'Create business account'}
            </Button>
          </div>
        </form>
        <p className="mt-5 text-sm text-muted">
          Already registered?{' '}
          <Link href="/login" className="font-medium text-water">
            Login
          </Link>
        </p>
        <p className="mt-4 hidden text-sm lg:block">
          <Link href="/" className="font-medium text-water">
            Back to home
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
