import type { Metadata } from 'next';
import { Suspense } from 'react';
import { StaffAuthShell } from '@/components/auth/staff-auth-shell';
import { LoadingState } from '@/components/ui/states';
import { ResetPasswordForm } from '@/features/auth/components/reset-password-form';

export const metadata: Metadata = { title: 'Reset password' };

export default function ResetPasswordPage() {
  return (
    <StaffAuthShell>
      <Suspense fallback={<LoadingState label="Loading…" />}>
        <ResetPasswordForm />
      </Suspense>
    </StaffAuthShell>
  );
}
