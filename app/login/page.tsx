import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { BrandMark } from '@/components/brand/brand-logo';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { LoadingState } from '@/components/ui/states';
import { LoginForm } from '@/features/auth/components/login-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <main className="relative min-h-dvh overflow-x-hidden bg-canvas lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      <section className="relative hidden overflow-hidden bg-[#0b1224] lg:flex lg:min-h-dvh lg:flex-col lg:justify-between lg:p-10 xl:p-14">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.22),transparent_34%),radial-gradient(circle_at_80%_20%,rgba(99,102,241,0.28),transparent_32%),linear-gradient(160deg,#0b1224_0%,#121a33_52%,#0b1224_100%)]" aria-hidden />
        <div className="pointer-events-none absolute -left-16 top-28 size-72 rounded-full bg-sky-400/15 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -right-10 bottom-10 size-80 rounded-full bg-indigo-400/15 blur-3xl" aria-hidden />

        <div className="relative flex items-center gap-3">
          <BrandMark size={42} priority />
          <div>
            <p className="text-lg font-semibold tracking-tight text-white">SkillBee</p>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/55">Admin console</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/8 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-sky-200">
            <Sparkles className="size-3.5" aria-hidden />
            Secure operations
          </p>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.12] tracking-tight text-white xl:text-5xl">
            Run the learning platform from one console.
          </h1>
          <p className="mt-4 max-w-md text-base leading-7 text-white/70">
            Manage courses, learners, commerce and live classes with role-based access.
          </p>
          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/8 px-4 py-3 backdrop-blur-md">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
              <ShieldCheck className="size-4" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">Permission controlled</p>
              <p className="mt-0.5 text-sm leading-5 text-white/70">Access follows the role assigned by the backend.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="relative flex min-h-dvh flex-col px-3 py-4 min-[360px]:px-4 sm:px-6 lg:items-center lg:justify-center lg:px-10 lg:py-10">
        <div className="flex items-center justify-between gap-3 lg:absolute lg:right-8 lg:top-6">
          <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
            <BrandMark size={32} priority />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">SkillBee Admin</p>
              <p className="truncate text-[11px] text-ink-muted">Super Admin console</p>
            </div>
          </div>
          <div className="ml-auto rounded-full border border-line bg-surface shadow-card">
            <ThemeToggle />
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[26.5rem] flex-1 flex-col justify-center py-5 sm:py-8 lg:py-0">
          <div className="rounded-[1.35rem] border border-line bg-surface p-4 shadow-card min-[360px]:rounded-[1.6rem] min-[360px]:p-5 sm:p-7 lg:p-8">
            <Suspense fallback={<LoadingState />}>
              <LoginForm />
            </Suspense>
          </div>
        </div>
      </section>
    </main>
  );
}
