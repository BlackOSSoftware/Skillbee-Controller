'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { BrandMark } from '@/components/brand/brand-logo';
import { useAccessibleModules } from '@/hooks/use-module-access';
import { useStaffChatUnreadDot } from '@/features/chat/hooks';
import { cn } from '@/lib/cn';
import { MODULE_GROUP_ORDER } from '@/lib/navigation';
import type { ModuleGroup, ModuleStatus } from '@/types/modules';

const statusHint: Partial<Record<ModuleStatus, { label: string; className: string }>> = {
  'missing-api': { label: 'No API', className: 'bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:bg-amber-400/10 dark:text-amber-200 dark:ring-amber-300/20' },
  partial: { label: 'Partial', className: 'bg-slate-500/[0.07] text-sidebar-ink-muted ring-slate-500/15 dark:bg-white/5 dark:ring-white/10' },
};

/** One soft accent per section; full class strings so Tailwind can see them. */
const GROUP_TONE: Record<ModuleGroup, { dot: string; tile: string; tileActive: string; icon: string; iconActive: string }> = {
  Overview: {
    dot: 'bg-primary-strong',
    tile: 'bg-primary/10 group-hover:bg-primary/15 dark:bg-primary/10 dark:group-hover:bg-primary/20',
    tileActive: 'bg-white/20 ring-white/30 dark:bg-white/20 dark:ring-white/30',
    icon: 'text-primary-strong dark:text-primary',
    iconActive: 'text-white dark:text-white',
  },
  People: {
    dot: 'bg-primary-strong',
    tile: 'bg-primary-strong/10 group-hover:bg-primary-strong/15 dark:bg-primary-strong/10 dark:group-hover:bg-primary-strong/20',
    tileActive: 'bg-white/20 ring-white/30 dark:bg-white/20 dark:ring-white/30',
    icon: 'text-primary-strong dark:text-primary',
    iconActive: 'text-white dark:text-white',
  },
  Learning: {
    dot: 'bg-accent',
    tile: 'bg-accent/10 group-hover:bg-accent/15 dark:bg-accent/10 dark:group-hover:bg-accent/20',
    tileActive: 'bg-white/20 ring-white/30 dark:bg-white/20 dark:ring-white/30',
    icon: 'text-accent dark:text-accent',
    iconActive: 'text-white dark:text-white',
  },
  Commerce: {
    dot: 'bg-warning',
    tile: 'bg-warning/10 group-hover:bg-warning/15 dark:bg-warning/10 dark:group-hover:bg-warning/20',
    tileActive: 'bg-white/20 ring-white/30 dark:bg-white/20 dark:ring-white/30',
    icon: 'text-warning dark:text-warning',
    iconActive: 'text-white dark:text-white',
  },
  Engagement: {
    dot: 'bg-danger',
    tile: 'bg-danger/10 group-hover:bg-danger/15 dark:bg-danger/10 dark:group-hover:bg-danger/20',
    tileActive: 'bg-white/20 ring-white/30 dark:bg-white/20 dark:ring-white/30',
    icon: 'text-danger dark:text-danger',
    iconActive: 'text-white dark:text-white',
  },
  'Content & SEO': {
    dot: 'bg-info',
    tile: 'bg-info/10 group-hover:bg-info/15 dark:bg-info/10 dark:group-hover:bg-info/20',
    tileActive: 'bg-white/20 ring-white/30 dark:bg-white/20 dark:ring-white/30',
    icon: 'text-info dark:text-info',
    iconActive: 'text-white dark:text-white',
  },
  Communication: {
    dot: 'bg-success',
    tile: 'bg-success/10 group-hover:bg-success/15 dark:bg-success/10 dark:group-hover:bg-success/20',
    tileActive: 'bg-white/20 ring-white/30 dark:bg-white/20 dark:ring-white/30',
    icon: 'text-success dark:text-success',
    iconActive: 'text-white dark:text-white',
  },
  System: {
    dot: 'bg-primary-strong',
    tile: 'bg-primary/10 group-hover:bg-primary/15 dark:bg-primary/10 dark:group-hover:bg-primary/20',
    tileActive: 'bg-white/20 ring-white/30 dark:bg-white/20 dark:ring-white/30',
    icon: 'text-primary-strong dark:text-primary',
    iconActive: 'text-white dark:text-white',
  },
};

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
  collapsed?: boolean;
}

export function Sidebar({ mobileOpen, onClose, collapsed = false }: SidebarProps) {
  const pathname = usePathname();
  const modules = useAccessibleModules();
  const chatUnread = useStaffChatUnreadDot();
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    navRef.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
  }, [pathname]);

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-30 bg-overlay transition-opacity lg:hidden',
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
        onClick={onClose}
        aria-hidden
      />
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex flex-col border-r border-sidebar-line bg-canvas text-sidebar-ink transition-[width,transform] duration-300 ease-out lg:translate-x-0',
          collapsed ? 'w-16' : 'w-72',
          'shadow-[1px_0_24px_-12px_rgb(45_49_66/0.12)] dark:shadow-[1px_0_24px_-12px_rgb(0_0_0/0.5)]',
          mobileOpen ? 'translate-x-0 shadow-pop' : '-translate-x-full lg:translate-x-0'
        )}
        aria-label="Main navigation"
      >
        <div className={cn('flex h-16 shrink-0 items-center', collapsed ? 'justify-center px-2' : 'justify-between px-4')}>
          <Link
            href="/dashboard"
            className="flex items-center gap-3 rounded-lg px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            onClick={onClose}
            title={collapsed ? 'SkillBee Admin' : undefined}
          >
            <BrandMark size={36} priority />
            {!collapsed ? (
              <span className="leading-tight">
                <span className="block text-[15px] font-bold tracking-tight text-primary">SkillBee</span>
                <span className="block text-[11px] font-medium text-sidebar-ink-muted">Admin console</span>
              </span>
            ) : null}
          </Link>
          <button
            className="rounded-md p-1.5 text-sidebar-ink-subtle transition-colors hover:bg-sidebar-hover hover:text-sidebar-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:hidden"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X className="size-4" />
          </button>
        </div>

        <nav ref={navRef} className="sidebar-scroll flex-1 overflow-y-auto overscroll-contain px-3 pb-6 pt-4">
          {MODULE_GROUP_ORDER.map((group) => {
            const items = modules.filter((m) => m.group === group);
            if (!items.length) return null;
            const tone = GROUP_TONE[group];
            return (
              <div key={group} className={cn('mb-5 last:mb-0', collapsed && 'mb-3')}>
                {!collapsed ? (
                  <p className="flex items-center gap-2 px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-sidebar-ink">
                    <span className={cn('size-1.5 rounded-full opacity-80', tone.dot)} aria-hidden />
                    {group}
                  </p>
                ) : (
                  <div className="mx-2 mb-2 border-t border-sidebar-line" aria-hidden />
                )}
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                    const Icon = item.icon;
                    const hint = statusHint[item.status];
                    return (
                      <li key={item.slug}>
                        <Link
                          href={item.href}
                          onClick={onClose}
                          aria-current={active ? 'page' : undefined}
                          title={item.label}
                          className={cn(
                            'group relative flex items-center gap-3 rounded-lg py-1.5 text-[13px] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                            collapsed ? 'justify-center px-2' : 'pl-2 pr-2.5',
                            active
                              ? 'bg-sidebar-active font-semibold text-white'
                              : 'font-medium text-sidebar-ink-muted hover:bg-sidebar-hover hover:text-sidebar-ink'
                          )}
                        >
                          <span
                            className={cn(
                              'absolute inset-y-2 -left-3 w-[3px] rounded-r-full bg-linear-to-b from-primary to-primary-strong transition-opacity duration-200',
                              active ? 'opacity-100' : 'opacity-0'
                            )}
                            aria-hidden
                          />
                          <span
                            className={cn(
                              'relative flex size-7 shrink-0 items-center justify-center rounded-md transition-all duration-200',
                              active ? cn('ring-1 ring-inset', tone.tileActive) : cn(tone.tile, 'motion-safe:group-hover:scale-105')
                            )}
                          >
                            <Icon className={cn('size-[15px] transition-colors duration-200', active ? tone.iconActive : tone.icon)} aria-hidden />
                            {item.slug === 'chat' && chatUnread ? (
                              <span
                                className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-danger ring-2 ring-canvas"
                                aria-label="Unread chat messages"
                              />
                            ) : null}
                          </span>
                          {!collapsed ? (
                            <>
                              <span className="min-w-0 flex-1 leading-snug transition-transform duration-200 motion-safe:group-hover:translate-x-0.5">{item.label}</span>
                              {hint ? (
                                <span className={cn('inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset', hint.className)}>{hint.label}</span>
                              ) : null}
                            </>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
