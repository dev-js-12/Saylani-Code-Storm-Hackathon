'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authService } from '@/services/auth.service';
import { getErrorMessage } from '@/services/api';
import { useAuthStore } from '@/store/auth';

const schema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Enter a valid email'),
    phone: z.string().optional(),
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .regex(/[A-Z]/, 'Include an uppercase letter')
      .regex(/[a-z]/, 'Include a lowercase letter')
      .regex(/[0-9]/, 'Include a number'),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormValues = z.infer<typeof schema>;

function RegisterForm() {
  const params = useSearchParams();
  const next = params.get('next');
  const setSession = useAuthStore((state) => state.setSession);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      const result = await authService.register({
        name: values.name,
        email: values.email,
        password: values.password,
        phone: values.phone || undefined,
      });
      setSession(result.user, result.token);
      toast.success('Account created');
      window.location.assign(next || '/citizen/dashboard');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  });

  return (
    <div className="w-full max-w-[480px] rounded-[28px] border border-white bg-white p-6 shadow-[0_24px_70px_rgba(11,31,58,0.12)] sm:p-8">
      <p className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-water lg:block">Citizen account</p>
      <h1 className="mt-2 text-3xl font-semibold text-navy">Register as citizen</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Create a citizen account to submit and track reports. Admins, NGOs, and field workers sign in from Login.
      </p>
      <form className="mt-7 space-y-4" onSubmit={onSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="name">Full name</Label>
            <Input id="name" autoComplete="name" className="h-11" {...form.register('name')} />
            {form.formState.errors.name ? <p className="mt-1 text-xs text-red-700">{form.formState.errors.name.message}</p> : null}
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" className="h-11" {...form.register('email')} />
            {form.formState.errors.email ? <p className="mt-1 text-xs text-red-700">{form.formState.errors.email.message}</p> : null}
          </div>
          <div>
            <Label htmlFor="phone">Phone (optional)</Label>
            <Input id="phone" autoComplete="tel" className="h-11" {...form.register('phone')} />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input id="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" className="h-11 pr-11" {...form.register('password')} />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                onClick={() => setShowPassword((value) => !value)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {form.formState.errors.password ? <p className="mt-1 text-xs text-red-700">{form.formState.errors.password.message}</p> : null}
          </div>
          <div>
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                className="h-11 pr-11"
                {...form.register('confirmPassword')}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                onClick={() => setShowConfirm((value) => !value)}
                aria-label="Toggle confirm password visibility"
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {form.formState.errors.confirmPassword ? (
              <p className="mt-1 text-xs text-red-700">{form.formState.errors.confirmPassword.message}</p>
            ) : null}
          </div>
        </div>
        <p className="text-xs leading-5 text-muted">Use at least 8 characters with uppercase, lowercase, and a number.</p>
        {error ? <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
        <Button className="h-11 w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Creating account…' : 'Create citizen account'}
        </Button>
      </form>
      <p className="mt-5 text-sm text-muted">
        Already registered?{' '}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="font-medium text-water">
          Login
        </Link>
      </p>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <Link href="/register/business" className="rounded-xl border border-border px-3 py-2.5 text-center text-sm font-medium text-navy hover:bg-slate-50">
          Register business
        </Link>
        <Link href="/register/tanker" className="rounded-xl border border-border px-3 py-2.5 text-center text-sm font-medium text-navy hover:bg-slate-50">
          Apply as tanker
        </Link>
      </div>
      <p className="mt-5 hidden text-sm lg:block">
        <Link href="/" className="font-medium text-water">
          Back to home
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="Join WaterWatch"
      title="Create a citizen account in a few steps."
      description="Register to report water issues, follow your submissions, and use nearby tanker search with your account."
    >
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
