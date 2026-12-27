'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { normalizeApiError } from '@/lib/api-error';
import { useForgotPasswordMutation } from '../hooks';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordForm() {
  const forgot = useForgotPasswordMutation();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!value) {
      setEmailError('Email is required');
      return;
    }
    if (!EMAIL_RE.test(value)) {
      setEmailError('Enter a valid email address');
      return;
    }
    setEmailError(null);
    forgot.mutate(value, {
      onSuccess: () => setSubmitted(true),
    });
  }

  if (submitted) {
    return (
      <div className="w-full">
        <h1 className="text-[1.45rem] font-semibold tracking-tight text-ink">Check your email</h1>
        <p className="mt-3 rounded-xl border border-success/25 bg-success/10 px-3 py-2 text-sm leading-6 text-success">
          If that email exists, a reset link has been sent. Check your inbox.
        </p>
        <Link href="/login" className="mt-5 inline-flex text-sm font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  const errorMessage = forgot.isError ? normalizeApiError(forgot.error).message : emailError;

  return (
    <div className="w-full">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Staff access</p>
      <h1 className="mt-2 text-[1.45rem] font-semibold tracking-tight text-ink">Reset your password</h1>
      <p className="mt-1.5 text-sm leading-6 text-ink-muted">
        Enter your instructor or admin email and we will send a reset link to this console.
      </p>

      <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-12 rounded-xl text-base sm:text-sm"
          />
        </div>

        {errorMessage ? (
          <p className="rounded-xl border border-danger/25 bg-danger/10 px-3 py-2 text-xs leading-5 text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <Button type="submit" className="h-12 w-full rounded-xl text-sm font-semibold" loading={forgot.isPending} disabled={!email}>
          Send reset link
        </Button>
      </form>

      <Link href="/login" className="mt-5 inline-flex text-sm font-medium text-primary hover:underline">
        Back to sign in
      </Link>
    </div>
  );
}
