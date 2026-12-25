'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, Suspense } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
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
    <div className="w-full max-w-[440px] rounded-[28px] border border-white bg-white p-6 shadow-[0_24px_70px_rgba(11,31,58,0.12)] sm:p-8">
      <div className="hidden lg:block">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-water">Welcome back</p>
      </div>
      <h1 className="mt-2 text-3xl font-semibold text-navy">Sign in</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        {next ? 'Sign in to continue to report submission.' : 'Use your WaterWatch account to open your workspace.'}
      </p>
      <form className="mt-7 space-y-4" onSubmit={onSubmit}>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" className="h-11" {...form.register('email')} />
          {form.formState.errors.email ? <p className="mt-1 text-xs text-red-700">{form.formState.errors.email.message}</p> : null}
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" className="h-11 pr-11" {...form.register('password')} />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted"
              onClick={() => setShow((value) => !value)}
              aria-label="Toggle password visibility"
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {form.formState.errors.password ? <p className="mt-1 text-xs text-red-700">{form.formState.errors.password.message}</p> : null}
        </div>
        {error ? <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
        <Button className="h-11 w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Signing in…' : 'Login'}
        </Button>
      </form>
      <p className="mt-5 text-sm text-muted">
        Need a citizen account?{' '}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : '/register'} className="font-medium text-water">
          Register as citizen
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

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="WaterWatch AI"
      title="Sign in to continue civic water work."
      description="Citizens report issues. Admins, NGOs, field workers, businesses, and tanker providers use the same Login page."
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
