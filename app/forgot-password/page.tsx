import type { Metadata } from 'next';
import { StaffAuthShell } from '@/components/auth/staff-auth-shell';
import { ForgotPasswordForm } from '@/features/auth/components/forgot-password-form';

export const metadata: Metadata = { title: 'Forgot password' };

export default function ForgotPasswordPage() {
  return (
    <StaffAuthShell>
      <ForgotPasswordForm />
    </StaffAuthShell>
  );
}
