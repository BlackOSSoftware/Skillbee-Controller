'use client';

import { AlertTriangle, BadgeCheck, CircleDashed, Globe, Pencil, ShieldCheck, Shuffle, Smartphone } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { useAuth } from '@/hooks/use-auth';
import { formatDate, formatRelative, titleCase } from '@/lib/format';
import { displayName, ROLE_SLUGS } from '@/lib/roles';
import type { AdminUser } from '@/types/users';
import { useUserDetail } from '../hooks';
import { userPolicy } from '../policy';
import { UserAvatar } from './user-avatar';
import { UserStatusBadge } from './user-status-badge';

interface UserDetailsDialogProps {
  userId: string | null;
  onClose: () => void;
  onEdit: (user: AdminUser) => void;
}

function Verified({ ok }: { ok: boolean | undefined }) {
  return ok ? (
    <span className="inline-flex items-center gap-1 text-success">
      <BadgeCheck className="size-3.5" aria-hidden /> Verified
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-ink-subtle">
      <CircleDashed className="size-3.5" aria-hidden /> Not verified
    </span>
  );
}

function platformBadge(platform?: string | null) {
  switch (platform) {
    case 'app':
      return { label: 'App', cls: 'border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400', icon: Smartphone };
    case 'admin':
    case 'instructor':
      return { label: titleCase(platform), cls: 'border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-400', icon: ShieldCheck };
    case 'web':
      return { label: 'Web', cls: 'border-line bg-surface-2/60 text-ink-muted', icon: Globe };
    default:
      return null;
  }
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-4 py-2.5 text-sm">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="col-span-2 min-w-0 break-words text-ink">{children}</dd>
    </div>
  );
}

export function UserDetailsDialog({ userId, onClose, onEdit }: UserDetailsDialogProps) {
  const { user: actor } = useAuth();
  const detail = useUserDetail(userId);
  const user = detail.data;

  return (
    <Dialog
      open={Boolean(userId)}
      onClose={onClose}
      size="md"
      title="User details"
      description="Live record from /admin/users/:id"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {user && userPolicy.canEdit(actor, user) ? (
            <Button onClick={() => onEdit(user)}>
              <Pencil className="size-4" aria-hidden />
              Edit user
            </Button>
          ) : null}
        </>
      }
    >
      {detail.isPending ? (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Skeleton className="size-14 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
          </div>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </div>
      ) : detail.isError ? (
        <ErrorState error={detail.error} onRetry={() => detail.refetch()} />
      ) : user ? (
        <>
          <div className="flex items-center gap-4">
            <UserAvatar user={user} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-ink">{displayName(user)}</p>
              <p className="truncate text-sm text-ink-muted">{user.email}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <UserStatusBadge status={user.status} />
                <Badge tone={user.role?.slug === ROLE_SLUGS.SUPER_ADMIN ? 'brand' : 'neutral'}>
                  {user.role?.name || titleCase(user.role?.slug || 'No role')}
                </Badge>
              </div>
            </div>
          </div>
          <dl className="mt-5 divide-y divide-line border-t border-line">
            <Row label="Phone">{user.phone || '—'}</Row>
            <Row label="Email">
              <Verified ok={user.emailVerified} />
            </Row>
            <Row label="Phone verification">
              <Verified ok={user.phoneVerified} />
            </Row>
            <Row label="Permissions">
              {user.role?.slug === ROLE_SLUGS.SUPER_ADMIN
                ? 'Full access (bypasses permission checks)'
                : `${user.role?.permissions?.length ?? 0} via ${user.role?.name ?? 'role'}`}
            </Row>
            <Row label="Last login">
              {user.lastLogin ? `${formatDate(user.lastLogin)} (${formatRelative(user.lastLogin)})` : 'Never'}
            </Row>
            <Row label="Last login IP">
              {user.ipInsights?.lastLoginIp || user.lastLoginIp ? (
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink">
                  <Globe className="size-3.5 text-ink-subtle" aria-hidden />
                  {user.ipInsights?.lastLoginIp || user.lastLoginIp}
                </span>
              ) : (
                '—'
              )}
            </Row>
            <Row label="Registered">{formatDate(user.createdAt)}</Row>
            <Row label="Last updated">{formatDate(user.updatedAt)}</Row>
            <Row label="User ID">
              <code className="font-mono text-xs text-ink-muted">{user.id}</code>
            </Row>
          </dl>

          {/* IP Security Alerts & Recent Login IPs */}
          {user.ipInsights && (user.ipInsights.isSharedIp || user.ipInsights.isMultiIp || user.ipInsights.recentIps.length > 0) ? (
            <div className="mt-5 space-y-3 border-t border-line pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                IP activity &amp; security
              </h3>

              {user.ipInsights.isSharedIp ? (
                <div className="rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs text-ink">
                  <p className="flex items-center gap-1.5 font-semibold text-danger">
                    <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
                    Shared IP detected ({user.ipInsights.sharedIpUserCount + 1} accounts on{' '}
                    <span className="font-mono">{user.ipInsights.lastLoginIp}</span>)
                  </p>
                  <p className="mt-1 text-ink-muted">Other accounts logging in from this same IP:</p>
                  <ul className="mt-1.5 space-y-1">
                    {user.ipInsights.sharedIpUsers.map((peer) => (
                      <li key={peer.id} className="flex items-center justify-between gap-2 text-ink">
                        <span className="truncate font-medium">{peer.name}</span>
                        <span className="truncate text-ink-muted">{peer.email}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {user.ipInsights.isMultiIp ? (
                <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-ink">
                  <p className="flex items-center gap-1.5 font-semibold text-warning">
                    <Shuffle className="size-3.5 shrink-0" aria-hidden />
                    Multiple IPs detected ({user.ipInsights.distinctIpCount} different IPs in recent logins)
                  </p>
                  <p className="mt-1 text-ink-muted">
                    This user has been logging in repeatedly from different IP addresses.
                  </p>
                </div>
              ) : null}

              {user.ipInsights.recentIps.length > 0 ? (
                <div className="rounded-lg border border-line bg-surface-2/40 p-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
                    Recent login IPs
                  </p>
                  <ul className="divide-y divide-line/70 text-xs">
                    {user.ipInsights.recentIps.slice(0, 6).map((entry, idx) => {
                      const badge = platformBadge(entry.platform);
                      const BadgeIcon = badge?.icon;
                      return (
                        <li key={`${entry.ip}-${entry.at}-${idx}`} className="flex items-center justify-between gap-3 py-1.5">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate font-mono text-ink">{entry.ip}</span>
                            {badge && BadgeIcon ? (
                              <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-px text-[10px] font-semibold ${badge.cls}`}>
                                <BadgeIcon className="size-2.5" aria-hidden />
                                {badge.label}
                              </span>
                            ) : null}
                          </span>
                          <span className="shrink-0 text-ink-subtle" title={formatDate(entry.at)}>
                            {formatRelative(entry.at)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}
    </Dialog>
  );
}
