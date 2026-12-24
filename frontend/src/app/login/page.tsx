'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, Suspense } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ROLE_HOME } from '@/lib/constants';
import { authService } from '@/services/auth.service';
import { getErrorMessage } from '@/services/api';
import { useAuthStore } from '@/store/auth';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

type FormValues = z.infer<typeof schema>;

function LoginForm() {
  const params = useSearchParams();
  const next = params.get('next');
  const setSession = useAuthStore((state) => state.setSession);
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      const result = await authService.login(values);
      setSession(result.user, result.token);
      toast.success('Signed in');
      const fallback = ROLE_HOME[result.user.role];
      const rolePrefix =
        result.user.role === 'TANKER_PROVIDER'
          ? '/tanker'
          : result.user.role === 'FIELD_WORKER'
            ? '/field-worker'
            : `/${result.user.role.toLowerCase()}`;
      const destination =
        next && (result.user.role === 'CITIZEN' || next.startsWith(rolePrefix) || next.startsWith('/sponsorship') || next.startsWith('/tankers') || next.startsWith('/routes'))
          ? next
          : fallback;
      window.location.assign(destination);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  });

  return (
    <Card className="w-full max-w-md shadow-xl">
      <CardContent className="space-y-5 p-6">
        <Logo />
        <div>
          <h1 className="text-2xl font-semibold text-navy">Sign in</h1>
          <p className="text-sm text-muted">
            {next ? 'Sign in to continue to report submission.' : 'Access your WaterWatch workspace.'}
          </p>
        </div>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" {...form.register('email')} />
            {form.formState.errors.email ? <p className="mt-1 text-xs text-red-700">{form.formState.errors.email.message}</p> : null}
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" {...form.register('password')} />
              <button type="button" className="absolute right-3 top-2.5 text-muted" onClick={() => setShow((value) => !value)} aria-label="Toggle password visibility">
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Signing in…' : 'Login'}
          </Button>
        </form>
        <p className="text-sm text-muted">
          Need an account?{' '}
          <Link href={next ? `/register?next=${encodeURIComponent(next)}` : '/register'} className="font-medium text-water">
            Register as citizen
          </Link>
        </p>
        <p className="text-sm text-muted">
          Businesses can <Link href="/register/business" className="font-medium text-water">register here</Link>.
          Tanker providers can <Link href="/register/tanker" className="font-medium text-water">apply here</Link>.
        </p>
        <p className="text-xs text-muted">
          <Link href="/" className="text-water">Back to home</Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="hero-mesh grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-end p-10 text-white lg:flex">
        <p className="text-xs uppercase tracking-[0.2em] text-cyan">WaterWatch AI</p>
        <h2 className="mt-4 max-w-md text-4xl font-semibold">Civic operations for water, rain, and community response.</h2>
        <p className="mt-4 max-w-md text-sm text-slate-200">Sign in to report issues, coordinate field work, or manage NGO participation.</p>
      </div>
      <div className="flex items-center justify-center px-4 py-10">
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
