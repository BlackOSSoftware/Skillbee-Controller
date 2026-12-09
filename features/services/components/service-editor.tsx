'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ExternalLink, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { useToast } from '@/providers/toast-provider';
import { normalizeApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import {
  useCreateService,
  useServiceCategories,
  useServiceDetail,
  useUpdateService,
  useUpdateServiceSections,
} from '../hooks';
import { SectionBuilder } from './section-builder';
import { ImageField } from './image-field';
import type {
  ServiceDetail,
  ServiceImageInput,
  ServiceSection,
  ServiceSeo,
  ServiceStatus,
  ServiceTemplate,
} from '@/types/services';
import type { ServiceInput } from '@/services/services.service';

type Tab = 'details' | 'sections' | 'seo';

const TEMPLATES: { value: ServiceTemplate; label: string; hint: string }[] = [
  { value: 'corporate', label: 'Corporate Professional', hint: 'Classic hero + clean section flow' },
  { value: 'healthcare', label: 'Pharmaceutical / Healthcare', hint: 'Clinical style, compliance focus' },
  { value: 'consulting', label: 'Consulting / Business', hint: 'Editorial typography, multi-column' },
  { value: 'minimal', label: 'Modern Minimal', hint: 'Spacious, large type, minimal cards' },
  { value: 'process', label: 'Process / Technical', hint: 'Step timelines and technical layouts' },
  { value: 'custom', label: 'Custom Section Layout', hint: 'Flexible per-section layouts' },
];

interface DetailsForm {
  title: string;
  slug: string;
  shortDescription: string;
  heroSubtitle: string;
  heroDescription: string;
  heroImage: ServiceImageInput;
  heroImageAlt: string;
  category: string;
  template: ServiceTemplate;
  accentColor: string;
  heroLayout: 'split' | 'centered' | 'minimal';
  primaryCtaText: string;
  primaryCtaUrl: string;
  secondaryCtaText: string;
  secondaryCtaUrl: string;
  isFeatured: boolean;
  showInNavbar: boolean;
  displayOrder: number;
  status: ServiceStatus;
}

function detailToForm(d: ServiceDetail): DetailsForm {
  return {
    title: d.title,
    slug: d.slug,
    shortDescription: d.shortDescription,
    heroSubtitle: d.heroSubtitle,
    heroDescription: d.heroDescription,
    heroImage: d.heroImage,
    heroImageAlt: d.heroImageAlt,
    category: d.category ?? '',
    template: d.template,
    accentColor: d.designSettings?.accentColor ?? '',
    heroLayout: d.designSettings?.heroLayout ?? 'split',
    primaryCtaText: d.primaryCTA?.text ?? '',
    primaryCtaUrl: d.primaryCTA?.url ?? '',
    secondaryCtaText: d.secondaryCTA?.text ?? '',
    secondaryCtaUrl: d.secondaryCTA?.url ?? '',
    isFeatured: d.isFeatured,
    showInNavbar: d.showInNavbar,
    displayOrder: d.displayOrder,
    status: d.status,
  };
}

function formToInput(f: DetailsForm): ServiceInput {
  return {
    title: f.title,
    slug: f.slug || undefined,
    shortDescription: f.shortDescription,
    heroSubtitle: f.heroSubtitle,
    heroDescription: f.heroDescription,
    heroImage: f.heroImage,
    heroImageAlt: f.heroImageAlt,
    category: f.category || null,
    template: f.template,
    designSettings: { accentColor: f.accentColor, heroLayout: f.heroLayout },
    primaryCTA: { text: f.primaryCtaText, url: f.primaryCtaUrl, style: 'primary' },
    secondaryCTA: { text: f.secondaryCtaText, url: f.secondaryCtaUrl, style: 'secondary' },
    isFeatured: f.isFeatured,
    showInNavbar: f.showInNavbar,
    displayOrder: f.displayOrder,
    status: f.status,
  };
}

function SeoTab({ seo, onChange }: { seo: ServiceSeo; onChange: (s: ServiceSeo) => void }) {
  const set = (key: keyof ServiceSeo, value: string | boolean | string[]) => {
    onChange({ ...seo, [key]: value });
  };
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-ink">Basic metadata</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field id="seo-title" label="SEO title">
            <Input value={seo.metaTitle ?? ''} onChange={(e) => set('metaTitle', e.target.value)} maxLength={120} />
          </Field>
          <Field id="seo-keyword" label="Focus keyword">
            <Input value={seo.focusKeyword ?? ''} onChange={(e) => set('focusKeyword', e.target.value)} maxLength={100} />
          </Field>
          <div className="sm:col-span-2">
            <Field id="seo-desc" label="Meta description">
              <Textarea rows={2} value={seo.metaDescription ?? ''} onChange={(e) => set('metaDescription', e.target.value)} maxLength={320} />
            </Field>
          </div>
          <Field id="seo-canonical" label="Canonical URL">
            <Input value={seo.canonicalUrl ?? ''} onChange={(e) => set('canonicalUrl', e.target.value)} placeholder="https://…" />
          </Field>
          <Field id="seo-imgalt" label="Image alt text (SEO)">
            <Input value={seo.imageAlt ?? ''} onChange={(e) => set('imageAlt', e.target.value)} maxLength={300} />
          </Field>
          <Field id="seo-kw2" label="Secondary keywords (comma separated)">
            <Input
              value={(seo.secondaryKeywords ?? []).join(', ')}
              onChange={(e) => set('secondaryKeywords', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field id="seo-index" label="Robots index">
              <Select value={seo.robotsIndex === false ? 'noindex' : 'index'} onChange={(e) => set('robotsIndex', e.target.value === 'index')}>
                <option value="index">Index</option>
                <option value="noindex">Noindex</option>
              </Select>
            </Field>
            <Field id="seo-follow" label="Robots follow">
              <Select value={seo.robotsFollow === false ? 'nofollow' : 'follow'} onChange={(e) => set('robotsFollow', e.target.value === 'follow')}>
                <option value="follow">Follow</option>
                <option value="nofollow">Nofollow</option>
              </Select>
            </Field>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-semibold text-ink">Open Graph</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field id="og-title" label="OG title">
            <Input value={seo.ogTitle ?? ''} onChange={(e) => set('ogTitle', e.target.value)} maxLength={120} />
          </Field>
          <Field id="og-image" label="OG image URL">
            <Input value={seo.ogImage ?? ''} onChange={(e) => set('ogImage', e.target.value)} placeholder="https://…" />
          </Field>
          <div className="sm:col-span-2">
            <Field id="og-desc" label="OG description">
              <Textarea rows={2} value={seo.ogDescription ?? ''} onChange={(e) => set('ogDescription', e.target.value)} maxLength={320} />
            </Field>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-semibold text-ink">Twitter / X</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field id="tw-title" label="Twitter title">
            <Input value={seo.twitterTitle ?? ''} onChange={(e) => set('twitterTitle', e.target.value)} maxLength={120} />
          </Field>
          <Field id="tw-image" label="Twitter image URL">
            <Input value={seo.twitterImage ?? ''} onChange={(e) => set('twitterImage', e.target.value)} placeholder="https://…" />
          </Field>
          <div className="sm:col-span-2">
            <Field id="tw-desc" label="Twitter description">
              <Textarea rows={2} value={seo.twitterDescription ?? ''} onChange={(e) => set('twitterDescription', e.target.value)} maxLength={320} />
            </Field>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-sm font-semibold text-ink">Structured data</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field id="seo-schema" label="Schema type">
            <Select value={seo.schemaType ?? 'Service'} onChange={(e) => set('schemaType', e.target.value)}>
              <option value="Service">Service</option>
              <option value="ProfessionalService">ProfessionalService</option>
              <option value="WebPage">WebPage</option>
            </Select>
          </Field>
        </div>
        <p className="mt-3 text-xs text-ink-muted">
          FAQ and breadcrumb schema are generated automatically on the public page when FAQ sections and breadcrumbs exist.
        </p>
      </Card>
    </div>
  );
}

export function ServiceEditor({ serviceId }: { serviceId?: string }) {
  const router = useRouter();
  const toast = useToast();
  const isEdit = Boolean(serviceId);

  const detailQuery = useServiceDetail(serviceId ?? null);
  const categoriesQuery = useServiceCategories();
  const createMutation = useCreateService();
  const updateMutation = useUpdateService(serviceId ?? '');
  const sectionsMutation = useUpdateServiceSections(serviceId ?? '');

  const [tab, setTab] = useState<Tab>('details');
  const [form, setForm] = useState<DetailsForm | null>(null);
  const [sections, setSections] = useState<ServiceSection[]>([]);
  const [seo, setSeo] = useState<ServiceSeo>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (detailQuery.data && !form) {
      setForm(detailToForm(detailQuery.data));
      setSections(detailQuery.data.sections ?? []);
      setSeo(detailQuery.data.seo ?? {});
    }
  }, [detailQuery.data, form]);

  const categories = categoriesQuery.data ?? [];
  const detail = detailQuery.data;

  const seoWarnings = useMemo(() => {
    const w: string[] = [];
    if (!seo.metaTitle?.trim()) w.push('Missing SEO title');
    if (!seo.metaDescription?.trim()) w.push('Missing meta description');
    if (!form?.heroImageAlt && !seo.imageAlt) w.push('Missing image alt text');
    return w;
  }, [seo, form?.heroImageAlt]);

  async function handleSaveDetails() {
    if (!form) return;
    if (!form.title.trim()) {
      toast.error('Service title is required.');
      return;
    }
    setSaving(true);
    try {
      const input = { ...formToInput(form), seo: seo as Record<string, unknown> };
      if (isEdit && serviceId) {
        const updated = await updateMutation.mutateAsync(input);
        setSeo(updated.seo ?? {});
        toast.success('Service saved.');
      } else {
        const created = await createMutation.mutateAsync(input);
        toast.success('Service created.');
        router.replace(`/services/${created.id}/edit`);
        return;
      }
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveSections() {
    if (!serviceId) {
      toast.error('Save the service details first, then add sections.');
      return;
    }
    setSaving(true);
    try {
      await sectionsMutation.mutateAsync(sections);
      toast.success('Sections saved.');
    } catch (err) {
      toast.error(normalizeApiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  if (isEdit && detailQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isEdit && detailQuery.isError) {
    return <ErrorState error={detailQuery.error} onRetry={() => detailQuery.refetch()} />;
  }

  if (!form) return null;

  const set = <K extends keyof DetailsForm>(key: K, value: DetailsForm[K]) => {
    setForm((f) => (f ? { ...f, [key]: value } : f));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => router.push('/services')}>
            <ArrowLeft className="size-4" aria-hidden />
            Back
          </Button>
          <div>
            <h1 className="text-xl font-bold text-ink">{isEdit ? 'Edit Service' : 'Add Service'}</h1>
            <p className="text-sm text-ink-muted">
              {isEdit && detail ? `${detail.title} · /services/${detail.slug}` : 'Create a new public service page.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isEdit && detail ? (
            <Link href={`/services/${detail.slug}`} target="_blank">
              <Button variant="secondary" size="sm">
                <ExternalLink className="size-4" aria-hidden />
                Preview
              </Button>
            </Link>
          ) : null}
          {tab === 'details' ? (
            <Button onClick={handleSaveDetails} loading={saving || updateMutation.isPending || createMutation.isPending}>
              <Save className="size-4" aria-hidden />
              Save details
            </Button>
          ) : tab === 'sections' ? (
            <Button onClick={handleSaveSections} loading={saving || sectionsMutation.isPending} disabled={!isEdit}>
              <Save className="size-4" aria-hidden />
              Save sections
            </Button>
          ) : (
            <Button onClick={handleSaveDetails} loading={saving || updateMutation.isPending}>
              <Save className="size-4" aria-hidden />
              Save SEO
            </Button>
          )}
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-lg border border-line bg-surface-2/60 p-1" role="tablist">
        {([
          ['details', 'Details'],
          ['sections', 'Sections'],
          ['seo', 'SEO'],
        ] as [Tab, string][]).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn(
              'shrink-0 rounded-md px-4 py-1.5 text-sm font-medium transition-colors',
              tab === key ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
            )}
          >
            {label}
            {key === 'seo' && seoWarnings.length > 0 ? (
              <span className="ml-1.5 rounded-full bg-warning/15 px-1.5 py-0.5 text-[10px] font-bold text-warning">
                {seoWarnings.length}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === 'details' ? (
        <div className="space-y-5">
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-ink">Basic information</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field id="f-title" label="Service title" required>
                <Input value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={200} />
              </Field>
              <Field id="f-slug" label="URL slug" hint="Used for /services/{slug}. Auto-generated from title if empty.">
                <Input value={form.slug} onChange={(e) => set('slug', e.target.value)} placeholder="my-service" />
              </Field>
              <div className="sm:col-span-2">
                <Field id="f-short" label="Short description" hint="Used on service cards and as fallback meta description.">
                  <Textarea rows={2} value={form.shortDescription} onChange={(e) => set('shortDescription', e.target.value)} maxLength={500} />
                </Field>
              </div>
              <Field id="f-sub" label="Hero subtitle">
                <Input value={form.heroSubtitle} onChange={(e) => set('heroSubtitle', e.target.value)} maxLength={300} />
              </Field>
              <Field id="f-cat" label="Category">
                <Select value={form.category} onChange={(e) => set('category', e.target.value)}>
                  <option value="">No category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
              </Field>
              <div className="sm:col-span-2">
                <Field id="f-hero-desc" label="Hero introduction">
                  <Textarea rows={5} value={form.heroDescription} onChange={(e) => set('heroDescription', e.target.value)} maxLength={5000} />
                </Field>
              </div>
              <ImageField
                id="f-hero-img"
                label="Hero image"
                value={form.heroImage}
                onChange={(v) => set('heroImage', v)}
                hint="Upload to Cloudinary or pick from the media library. Replacing or removing deletes the old file."
              />
              <Field id="f-hero-alt" label="Hero image alt text">
                <Input value={form.heroImageAlt} onChange={(e) => set('heroImageAlt', e.target.value)} maxLength={300} />
              </Field>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold text-ink">Calls to action</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field id="f-cta1-text" label="Primary button text">
                <Input value={form.primaryCtaText} onChange={(e) => set('primaryCtaText', e.target.value)} maxLength={120} />
              </Field>
              <Field id="f-cta1-url" label="Primary button link">
                <Input value={form.primaryCtaUrl} onChange={(e) => set('primaryCtaUrl', e.target.value)} placeholder="/contact" />
              </Field>
              <Field id="f-cta2-text" label="Secondary button text">
                <Input value={form.secondaryCtaText} onChange={(e) => set('secondaryCtaText', e.target.value)} maxLength={120} />
              </Field>
              <Field id="f-cta2-url" label="Secondary button link">
                <Input value={form.secondaryCtaUrl} onChange={(e) => set('secondaryCtaUrl', e.target.value)} placeholder="/services" />
              </Field>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold text-ink">Design & publishing</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field id="f-template" label="Page template">
                <Select value={form.template} onChange={(e) => set('template', e.target.value as ServiceTemplate)}>
                  {TEMPLATES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </Select>
                <p className="mt-1 text-xs text-ink-subtle">{TEMPLATES.find((t) => t.value === form.template)?.hint}</p>
              </Field>
              <Field id="f-hero-layout" label="Hero layout">
                <Select value={form.heroLayout} onChange={(e) => set('heroLayout', e.target.value as DetailsForm['heroLayout'])}>
                  <option value="split">Split (image + text)</option>
                  <option value="centered">Centered</option>
                  <option value="minimal">Minimal</option>
                </Select>
              </Field>
              <Field id="f-accent" label="Accent color (optional hex)">
                <Input value={form.accentColor} onChange={(e) => set('accentColor', e.target.value)} placeholder="#0e7c66" maxLength={20} />
              </Field>
              <Field id="f-order" label="Display order">
                <Input type="number" min={0} value={form.displayOrder} onChange={(e) => set('displayOrder', Number(e.target.value))} />
              </Field>
              <Field id="f-status" label="Status">
                <Select value={form.status} onChange={(e) => set('status', e.target.value as ServiceStatus)}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </Select>
              </Field>
              <div className="flex items-end gap-6 pb-1">
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input type="checkbox" checked={form.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} className="size-4 accent-primary" />
                  Featured
                </label>
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input type="checkbox" checked={form.showInNavbar} onChange={(e) => set('showInNavbar', e.target.checked)} className="size-4 accent-primary" />
                  Show in navbar
                </label>
              </div>
            </div>
          </Card>
        </div>
      ) : null}

      {tab === 'sections' ? (
        <div>
          {!isEdit ? (
            <Card className="mb-4 border-warning/40 bg-warning/5 px-5 py-4 text-sm text-ink">
              Save the service details first — sections can then be added and saved.
            </Card>
          ) : null}
          <SectionBuilder sections={sections} onChange={setSections} />
        </div>
      ) : null}

      {tab === 'seo' ? (
        <div>
          {seoWarnings.length > 0 ? (
            <Card className="mb-4 border-warning/40 bg-warning/5 px-5 py-4">
              <p className="text-sm font-medium text-ink">SEO recommendations</p>
              <ul className="mt-1 list-inside list-disc text-xs text-ink-muted">
                {seoWarnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </Card>
          ) : null}
          <SeoTab seo={seo} onChange={setSeo} />
        </div>
      ) : null}
    </div>
  );
}
