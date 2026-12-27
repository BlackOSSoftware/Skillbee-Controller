import type { ReactNode } from 'react';
import { BrandMark } from '@/components/brand/brand-logo';
import { ThemeToggle } from '@/components/layout/theme-toggle';

export function StaffAuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="relative min-h-dvh overflow-x-hidden bg-canvas">
      <section className="relative flex min-h-dvh flex-col px-3 py-4 min-[360px]:px-4 sm:px-6 lg:items-center lg:justify-center lg:px-10 lg:py-10">
        <div className="flex items-center justify-between gap-3 lg:absolute lg:right-8 lg:top-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark size={32} priority />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">SkillBee Admin</p>
              <p className="truncate text-[11px] text-ink-muted">Staff console</p>
            </div>
          </div>
          <div className="ml-auto rounded-full border border-line bg-surface shadow-card">
            <ThemeToggle />
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[26.5rem] flex-1 flex-col justify-center py-5 sm:py-8 lg:py-0">
          <div className="rounded-[1.35rem] border border-line bg-surface p-4 shadow-card min-[360px]:rounded-[1.6rem] min-[360px]:p-5 sm:p-7 lg:p-8">
            {children}
          </div>
        </div>
      </section>
    </main>
  );
}
