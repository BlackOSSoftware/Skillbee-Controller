'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { normalizeApiError } from '@/lib/api-error';
import { useResetPasswordMutation } from '../hooks';

function passwordError(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (password.length > 128) return 'Password must be at most 128 characters';
  if (!/[A-Z]/.test(password)) return 'Password must include an uppercase letter';
  if (!/[a-z]/.test(password)) return 'Password must include a lowercase letter';
  if (!/[0-9]/.test(password)) return 'Password must include a number';
  return null;
}

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const reset = useResetPasswordMutation();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextError = passwordError(password) ?? (password !== confirmPassword ? 'Passwords do not match' : null);
    setFieldError(nextError);
    if (nextError || !token) return;

    reset.mutate(
      { token, password },
      {
        onSuccess: () => {
          setDone(true);
          setTimeout(() => router.replace('/login'), 2500);
        },
      }
    );
  }

  if (!token) {
    return (
      <div className="w-full">
        <h1 className="text-[1.45rem] font-semibold tracking-tight text-ink">Reset link missing</h1>
        <p className="mt-3 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2 text-sm leading-6 text-danger">
          This reset link is missing its token. Request a new reset link.
        </p>
        <Link href="/forgot-password" className="mt-5 inline-flex text-sm font-medium text-primary hover:underline">
          Request a new link
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="w-full">
        <h1 className="text-[1.45rem] font-semibold tracking-tight text-ink">Password updated</h1>
        <p className="mt-3 rounded-xl border border-success/25 bg-success/10 px-3 py-2 text-sm leading-6 text-success">
          Password updated successfully. Redirecting you to sign in…
        </p>
      </div>
    );
  }

  const errorMessage = fieldError ?? (reset.isError ? normalizeApiError(reset.error).message : null);

  return (
    <div className="w-full">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Staff access</p>
      <h1 className="mt-2 text-[1.45rem] font-semibold tracking-tight text-ink">Choose a new password</h1>
      <p className="mt-1.5 text-sm leading-6 text-ink-muted">Use at least 8 characters with upper, lower case and a number.</p>

      <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
        <div>
          <Label htmlFor="password">New password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-12 rounded-xl text-base sm:text-sm"
          />
        </div>
        <div>
          <Label htmlFor="confirmPassword">Confirm new password</Label>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="h-12 rounded-xl text-base sm:text-sm"
          />
        </div>

        {errorMessage ? (
          <p className="rounded-xl border border-danger/25 bg-danger/10 px-3 py-2 text-xs leading-5 text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <Button type="submit" className="h-12 w-full rounded-xl text-sm font-semibold" loading={reset.isPending} disabled={!password || !confirmPassword}>
          Update password
        </Button>
      </form>

      <Link href="/login" className="mt-5 inline-flex text-sm font-medium text-primary hover:underline">
        Back to sign in
      </Link>
    </div>
  );
}
