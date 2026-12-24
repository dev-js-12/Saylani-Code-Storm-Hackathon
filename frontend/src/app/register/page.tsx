'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authService } from '@/services/auth.service';
import { getErrorMessage } from '@/services/api';
import { useAuthStore } from '@/store/auth';

const schema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email(),
    phone: z.string().optional(),
    password: z
      .string()
      .min(8)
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
    <Card className="w-full max-w-md shadow-xl">
      <CardContent className="space-y-5 p-6">
        <Logo />
        <div>
          <h1 className="text-2xl font-semibold text-navy">Register as citizen</h1>
          <p className="text-sm text-muted">This form creates a citizen account. Admins, NGOs, and field workers sign in from Login.</p>
        </div>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div>
            <Label htmlFor="name">Full name</Label>
            <Input id="name" {...form.register('name')} />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...form.register('email')} />
          </div>
          <div>
            <Label htmlFor="phone">Phone (optional)</Label>
            <Input id="phone" {...form.register('phone')} />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" {...form.register('password')} />
          </div>
          <div>
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <Input id="confirmPassword" type="password" {...form.register('confirmPassword')} />
          </div>
          {Object.values(form.formState.errors)[0]?.message ? (
            <p className="text-sm text-red-700">{Object.values(form.formState.errors)[0]?.message}</p>
          ) : null}
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Creating account…' : 'Register'}
          </Button>
        </form>
        <p className="text-sm text-muted">
          Already registered?{' '}
          <Link href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="font-medium text-water">
            Login
          </Link>
        </p>
        <p className="text-sm text-muted">
          Register a <Link href="/register/business" className="font-medium text-water">business account</Link>
          {' '}or apply as a <Link href="/register/tanker" className="font-medium text-water">tanker provider</Link>.
        </p>
      </CardContent>
    </Card>
  );
}

export default function RegisterPage() {
  return (
    <div className="hero-mesh flex min-h-screen items-center justify-center px-4 py-10">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
