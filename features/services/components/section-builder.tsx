'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ImageField } from './image-field';
import type {
  ServiceSection,
  ServiceSectionItem,
  ServiceSectionType,
} from '@/types/services';

export const SECTION_TYPE_LABELS: Record<ServiceSectionType, string> = {
  'text-image': 'Text + Image',
  features: 'Features / Benefits',
  'icon-grid': 'Icon Grid',
  process: 'Process / Steps',
  'services-grid': 'Services Grid',
  columns: 'Multi-column Content',
  checklist: 'Checklist / Bullets',
  cta: 'CTA Section',
  stats: 'Statistics',
  faq: 'FAQ',
  'rich-text': 'Rich Text',
  testimonial: 'Testimonials',
  custom: 'Custom Content',
};

export const ICON_OPTIONS = [
  'award', 'badge-check', 'book-open', 'briefcase', 'building', 'calendar',
  'check', 'check-circle', 'clipboard', 'clock', 'cpu', 'database', 'droplet',
  'edit', 'file', 'file-text', 'flask', 'folder', 'gauge', 'globe', 'headset',
  'heart-pulse', 'layers', 'lightbulb', 'line-chart', 'lock', 'mail', 'map-pin',
  'monitor', 'phone', 'play', 'refresh', 'search', 'settings', 'share', 'shield',
  'sparkles', 'star', 'target', 'trending-up', 'users', 'wind', 'zap',
] as const;

const ITEM_FIELD_TYPES: Record<ServiceSectionType, { label: string; fields: (keyof ServiceSectionItem)[] } | null> = {
  'text-image': null,
  features: { label: 'Feature', fields: ['icon', 'title', 'description', 'bullets'] },
  'icon-grid': { label: 'Card', fields: ['icon', 'title', 'description', 'bullets'] },
  process: { label: 'Stage', fields: ['step', 'icon', 'title', 'description'] },
  'services-grid': { label: 'Service card', fields: ['icon', 'title', 'description', 'link', 'linkText'] },
  columns: { label: 'Column', fields: ['icon', 'title', 'description', 'bullets'] },
  checklist: { label: 'Bullet', fields: ['icon', 'title'] },
  cta: null,
  stats: null,
  faq: null,
  'rich-text': null,
  testimonial: null,
  custom: { label: 'Item', fields: ['icon', 'title', 'description', 'bullets', 'link', 'linkText'] },
};

const USES_ITEMS: ServiceSectionType[] = ['features', 'icon-grid', 'process', 'services-grid', 'columns', 'checklist', 'custom'];
const USES_FAQS: ServiceSectionType[] = ['faq'];
const USES_STATS: ServiceSectionType[] = ['stats'];
const USES_RICHTEXT: ServiceSectionType[] = ['rich-text'];
const USES_CTA: ServiceSectionType[] = ['cta'];

export function emptySection(type: ServiceSectionType, order: number): ServiceSection {
  return {
    type,
    heading: '',
    subtitle: '',
    description: '',
    image: '',
    imageAlt: '',
    imagePosition: 'right',
    layout: 'default',
    align: 'left',
    background: 'default',
    visible: true,
    order,
    items: [],
    faqs: [],
    stats: [],
    cta: { text: '', url: '', style: 'primary' },
    backgroundImage: '',
    richText: '',
  };
}

function IconSelect({ value, onChange, id }: { value: string; onChange: (v: string) => void; id: string }) {
  return (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">No icon</option>
      {ICON_OPTIONS.map((icon) => (
        <option key={icon} value={icon}>{icon}</option>
      ))}
    </Select>
  );
}

function ItemEditor({
  item,
  index,
  fields,
  onChange,
  onRemove,
}: {
  item: ServiceSectionItem;
  index: number;
  fields: (keyof ServiceSectionItem)[];
  onChange: (next: ServiceSectionItem) => void;
  onRemove: () => void;
}) {
  const set = (key: keyof ServiceSectionItem, value: string | number | string[] | undefined) => {
    onChange({ ...item, [key]: value });
  };
  const has = (f: keyof ServiceSectionItem) => fields.includes(f);

  return (
    <div className="rounded-lg border border-line bg-surface-2/40 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Item {index + 1}</span>
        <button type="button" onClick={onRemove} className="rounded p-1 text-ink-subtle hover:bg-surface-2 hover:text-danger" aria-label="Remove item">
          <Trash2 className="size-3.5" aria-hidden />
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {has('step') ? (
          <Field id={`it-step-${index}`} label="Step #">
            <Input type="number" min={0} value={item.step ?? ''} onChange={(e) => set('step', Number(e.target.value))} />
          </Field>
        ) : null}
        {has('icon') ? (
          <Field id={`it-icon-${index}`} label="Icon">
            <IconSelect id={`it-icon-${index}`} value={item.icon ?? ''} onChange={(v) => set('icon', v)} />
          </Field>
        ) : null}
        {has('title') || has('heading') ? (
          <Field id={`it-title-${index}`} label="Title">
            <Input value={item.title ?? item.heading ?? ''} onChange={(e) => set('title', e.target.value)} />
          </Field>
        ) : null}
        {has('value') ? (
          <Field id={`it-value-${index}`} label="Value">
            <Input value={item.value ?? ''} onChange={(e) => set('value', e.target.value)} />
          </Field>
        ) : null}
        {has('label') ? (
          <Field id={`it-label-${index}`} label="Label">
            <Input value={item.label ?? ''} onChange={(e) => set('label', e.target.value)} />
          </Field>
        ) : null}
        {has('link') ? (
          <Field id={`it-link-${index}`} label="Link URL">
            <Input value={item.link ?? ''} onChange={(e) => set('link', e.target.value)} placeholder="/services/… or https://…" />
          </Field>
        ) : null}
        {has('linkText') ? (
          <Field id={`it-linktext-${index}`} label="Link text">
            <Input value={item.linkText ?? ''} onChange={(e) => set('linkText', e.target.value)} />
          </Field>
        ) : null}
        {has('description') || has('text') ? (
          <div className="sm:col-span-2">
            <Field id={`it-desc-${index}`} label="Description">
              <Textarea rows={2} value={item.description ?? item.text ?? ''} onChange={(e) => set('description', e.target.value)} />
            </Field>
          </div>
        ) : null}
        {has('bullets') ? (
          <div className="sm:col-span-2">
            <Field id={`it-bullets-${index}`} label="Bullet points (one per line)">
              <Textarea
                rows={3}
                value={(item.bullets ?? []).join('\n')}
                onChange={(e) => set('bullets', e.target.value.split('\n').map((l) => l.trim()).filter(Boolean))}
              />
            </Field>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function SectionEditor({
  section,
  index,
  total,
  onChange,
  onRemove,
  onDuplicate,
  onMove,
}: {
  section: ServiceSection;
  index: number;
  total: number;
  onChange: (next: ServiceSection) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const [open, setOpen] = useState(index === 0);
  const set = <K extends keyof ServiceSection>(key: K, value: ServiceSection[K]) => {
    onChange({ ...section, [key]: value });
  };
  const itemConfig = ITEM_FIELD_TYPES[section.type];
  const usesItems = USES_ITEMS.includes(section.type);

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line/60 bg-surface-2/50 px-4 py-2.5">
        <GripVertical className="size-4 text-ink-subtle" aria-hidden />
        <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
          {index + 1}. {SECTION_TYPE_LABELS[section.type]}
        </span>
        <span className="min-w-0 flex-1 truncate text-xs text-ink-muted">
          {section.heading || 'Untitled section'}
        </span>
        {!section.visible ? <span className="text-[11px] text-ink-subtle">Hidden</span> : null}
        <div className="flex items-center gap-0.5">
          <button type="button" onClick={() => onMove(-1)} disabled={index === 0} className="rounded p-1 text-ink-subtle hover:bg-surface-2 disabled:opacity-30" aria-label="Move up"><ArrowUp className="size-4" aria-hidden /></button>
          <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} className="rounded p-1 text-ink-subtle hover:bg-surface-2 disabled:opacity-30" aria-label="Move down"><ArrowDown className="size-4" aria-hidden /></button>
          <button type="button" onClick={onDuplicate} className="rounded p-1 text-ink-subtle hover:bg-surface-2" aria-label="Duplicate section"><Copy className="size-4" aria-hidden /></button>
          <button type="button" onClick={onRemove} className="rounded p-1 text-ink-subtle hover:bg-surface-2 hover:text-danger" aria-label="Delete section"><Trash2 className="size-4" aria-hidden /></button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setOpen((v) => !v)}>
            {open ? 'Collapse' : 'Edit'}
          </Button>
        </div>
      </div>

      {open ? (
        <div className="space-y-5 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id={`sec-type-${index}`} label="Section type">
              <Select
                value={section.type}
                onChange={(e) => {
                  const type = e.target.value as ServiceSectionType;
                  onChange({ ...emptySection(type, section.order), ...section, type });
                }}
              >
                {(Object.keys(SECTION_TYPE_LABELS) as ServiceSectionType[]).map((t) => (
                  <option key={t} value={t}>{SECTION_TYPE_LABELS[t]}</option>
                ))}
              </Select>
            </Field>
            <Field id={`sec-vis-${index}`} label="Visibility">
              <Select value={section.visible ? 'visible' : 'hidden'} onChange={(e) => set('visible', e.target.value === 'visible')}>
                <option value="visible">Visible</option>
                <option value="hidden">Hidden</option>
              </Select>
            </Field>
            <Field id={`sec-head-${index}`} label="Heading">
              <Input value={section.heading} onChange={(e) => set('heading', e.target.value)} />
            </Field>
            <Field id={`sec-sub-${index}`} label="Subtitle">
              <Input value={section.subtitle} onChange={(e) => set('subtitle', e.target.value)} />
            </Field>
            <div className="sm:col-span-2">
              <Field id={`sec-desc-${index}`} label="Description">
                <Textarea rows={3} value={section.description} onChange={(e) => set('description', e.target.value)} />
              </Field>
            </div>
            <Field id={`sec-layout-${index}`} label="Layout">
              <Select value={section.layout} onChange={(e) => set('layout', e.target.value as ServiceSection['layout'])}>
                <option value="default">Default</option>
                <option value="split">Split</option>
                <option value="grid">Grid</option>
                <option value="timeline">Timeline</option>
                <option value="centered">Centered</option>
                <option value="cards">Cards</option>
              </Select>
            </Field>
            <Field id={`sec-align-${index}`} label="Alignment">
              <Select value={section.align} onChange={(e) => set('align', e.target.value as ServiceSection['align'])}>
                <option value="left">Left</option>
                <option value="center">Center</option>
              </Select>
            </Field>
            <Field id={`sec-bg-${index}`} label="Background">
              <Select value={section.background} onChange={(e) => set('background', e.target.value as ServiceSection['background'])}>
                <option value="default">Default</option>
                <option value="surface">Surface</option>
                <option value="navy">Navy</option>
                <option value="brand">Brand</option>
              </Select>
            </Field>
            {section.type === 'text-image' ? (
              <Field id={`sec-imgpos-${index}`} label="Image position">
                <Select value={section.imagePosition} onChange={(e) => set('imagePosition', e.target.value as 'left' | 'right')}>
                  <option value="right">Right</option>
                  <option value="left">Left</option>
                </Select>
              </Field>
            ) : null}
            <ImageField
              id={`sec-img-${index}`}
              label="Section image"
              value={section.image}
              onChange={(v) => set('image', v)}
            />
            <Field id={`sec-imgalt-${index}`} label="Image alt text">
              <Input value={section.imageAlt} onChange={(e) => set('imageAlt', e.target.value)} />
            </Field>
            <ImageField
              id={`sec-bgimg-${index}`}
              label="Background image (optional)"
              value={section.backgroundImage}
              onChange={(v) => set('backgroundImage', v)}
            />
          </div>

          {usesItems && itemConfig ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-ink">{itemConfig.label}s</h4>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => set('items', [...section.items, {}])}
                >
                  <Plus className="size-3.5" aria-hidden />
                  Add {itemConfig.label}
                </Button>
              </div>
              {section.items.length === 0 ? (
                <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-xs text-ink-muted">
                  No items yet — add at least one {itemConfig.label.toLowerCase()}.
                </p>
              ) : (
                section.items.map((item, i) => (
                  <ItemEditor
                    key={i}
                    item={item}
                    index={i}
                    fields={itemConfig.fields}
                    onChange={(next) => {
                      const items = [...section.items];
                      items[i] = next;
                      set('items', items);
                    }}
                    onRemove={() => set('items', section.items.filter((_, j) => j !== i))}
                  />
                ))
              )}
            </div>
          ) : null}

          {USES_FAQS.includes(section.type) ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-ink">Questions & answers</h4>
                <Button type="button" variant="secondary" size="sm" onClick={() => set('faqs', [...section.faqs, { question: '', answer: '' }])}>
                  <Plus className="size-3.5" aria-hidden />
                  Add FAQ
                </Button>
              </div>
              {section.faqs.map((faq, i) => (
                <div key={i} className="rounded-lg border border-line bg-surface-2/40 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">FAQ {i + 1}</span>
                    <button type="button" onClick={() => set('faqs', section.faqs.filter((_, j) => j !== i))} className="rounded p-1 text-ink-subtle hover:text-danger" aria-label="Remove FAQ">
                      <Trash2 className="size-3.5" aria-hidden />
                    </button>
                  </div>
                  <div className="grid gap-3">
                    <Field id={`faq-q-${index}-${i}`} label="Question">
                      <Input value={faq.question} onChange={(e) => {
                        const faqs = [...section.faqs];
                        faqs[i] = { ...faq, question: e.target.value };
                        set('faqs', faqs);
                      }} />
                    </Field>
                    <Field id={`faq-a-${index}-${i}`} label="Answer">
                      <Textarea rows={2} value={faq.answer} onChange={(e) => {
                        const faqs = [...section.faqs];
                        faqs[i] = { ...faq, answer: e.target.value };
                        set('faqs', faqs);
                      }} />
                    </Field>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {USES_STATS.includes(section.type) ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-ink">Statistics</h4>
                <Button type="button" variant="secondary" size="sm" onClick={() => set('stats', [...section.stats, { value: '', label: '', description: '' }])}>
                  <Plus className="size-3.5" aria-hidden />
                  Add stat
                </Button>
              </div>
              {section.stats.map((stat, i) => (
                <div key={i} className="grid gap-3 rounded-lg border border-line bg-surface-2/40 p-3 sm:grid-cols-3">
                  <Field id={`stat-v-${index}-${i}`} label="Value">
                    <Input value={stat.value} onChange={(e) => {
                      const stats = [...section.stats];
                      stats[i] = { ...stat, value: e.target.value };
                      set('stats', stats);
                    }} />
                  </Field>
                  <Field id={`stat-l-${index}-${i}`} label="Label">
                    <Input value={stat.label} onChange={(e) => {
                      const stats = [...section.stats];
                      stats[i] = { ...stat, label: e.target.value };
                      set('stats', stats);
                    }} />
                  </Field>
                  <Field id={`stat-d-${index}-${i}`} label="Description">
                    <Input value={stat.description ?? ''} onChange={(e) => {
                      const stats = [...section.stats];
                      stats[i] = { ...stat, description: e.target.value };
                      set('stats', stats);
                    }} />
                  </Field>
                </div>
              ))}
            </div>
          ) : null}

          {USES_CTA.includes(section.type) ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <Field id={`cta-text-${index}`} label="Button text">
                <Input value={section.cta?.text ?? ''} onChange={(e) => set('cta', { ...(section.cta ?? { style: 'primary' }), text: e.target.value, url: section.cta?.url ?? '', style: section.cta?.style ?? 'primary' })} />
              </Field>
              <Field id={`cta-url-${index}`} label="Button URL">
                <Input value={section.cta?.url ?? ''} onChange={(e) => set('cta', { ...(section.cta ?? { text: '', style: 'primary' }), text: section.cta?.text ?? '', url: e.target.value, style: section.cta?.style ?? 'primary' })} />
              </Field>
              <Field id={`cta-style-${index}`} label="Button style">
                <Select value={section.cta?.style ?? 'primary'} onChange={(e) => set('cta', { ...(section.cta ?? { text: '', url: '' }), text: section.cta?.text ?? '', url: section.cta?.url ?? '', style: e.target.value as 'primary' | 'secondary' | 'outline' })}>
                  <option value="primary">Primary</option>
                  <option value="secondary">Secondary</option>
                  <option value="outline">Outline</option>
                </Select>
              </Field>
            </div>
          ) : null}

          {USES_RICHTEXT.includes(section.type) ? (
            <Field id={`rt-${index}`} label="Rich text (HTML allowed: p, ul, ol, li, strong, em, a, h3, h4 — sanitized on save)">
              <Textarea rows={8} value={section.richText} onChange={(e) => set('richText', e.target.value)} />
            </Field>
          ) : null}

          {section.type === 'testimonial' ? (
            <p className="rounded-lg border border-line bg-surface-2/40 px-4 py-3 text-xs text-ink-muted">
              This section automatically renders approved testimonials from the existing testimonial system.
              No content needed here — just set the heading and description above.
            </p>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

export function SectionBuilder({
  sections,
  onChange,
}: {
  sections: ServiceSection[];
  onChange: (sections: ServiceSection[]) => void;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const ordered = [...sections].sort((a, b) => a.order - b.order);

  function commit(next: ServiceSection[]) {
    onChange(next.map((s, i) => ({ ...s, order: i })));
  }

  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= ordered.length) return;
    const next = [...ordered];
    [next[index], next[target]] = [next[target], next[index]];
    commit(next);
  }

  function onDrop(target: number) {
    if (dragIndex === null || dragIndex === target) {
      setDragIndex(null);
      setOverIndex(null);
      return;
    }
    const next = [...ordered];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(target, 0, moved);
    commit(next);
    setDragIndex(null);
    setOverIndex(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-ink">Page sections</h3>
          <p className="text-xs text-ink-muted">
            {ordered.length} section{ordered.length === 1 ? '' : 's'} — rendered top to bottom on the public page.
          </p>
        </div>
        <Select
          value=""
          onChange={(e) => {
            if (!e.target.value) return;
            commit([...ordered, emptySection(e.target.value as ServiceSectionType, ordered.length)]);
          }}
          className="w-52"
          aria-label="Add section"
        >
          <option value="">+ Add section…</option>
          {(Object.keys(SECTION_TYPE_LABELS) as ServiceSectionType[]).map((t) => (
            <option key={t} value={t}>{SECTION_TYPE_LABELS[t]}</option>
          ))}
        </Select>
      </div>

      {ordered.length === 0 ? (
        <Card className="px-5 py-12 text-center">
          <p className="text-sm font-medium text-ink">No sections yet</p>
          <p className="mt-1 text-xs text-ink-muted">Add sections to build the service page content.</p>
        </Card>
      ) : (
        ordered.map((section, i) => (
          <div
            key={section._id ?? `new-${i}`}
            draggable
            onDragStart={() => setDragIndex(i)}
            onDragOver={(e) => {
              e.preventDefault();
              setOverIndex(i);
            }}
            onDragLeave={() => setOverIndex((v) => (v === i ? null : v))}
            onDrop={() => onDrop(i)}
            onDragEnd={() => {
              setDragIndex(null);
              setOverIndex(null);
            }}
            className={overIndex === i && dragIndex !== i ? 'rounded-xl ring-2 ring-primary/40' : ''}
          >
            <SectionEditor
              section={section}
              index={i}
              total={ordered.length}
              onChange={(next) => {
                const updated = [...ordered];
                updated[i] = next;
                commit(updated);
              }}
              onRemove={() => commit(ordered.filter((_, j) => j !== i))}
              onDuplicate={() => {
                const copy = { ...section, items: [...section.items], faqs: [...section.faqs], stats: [...section.stats] };
                const next = [...ordered];
                next.splice(i + 1, 0, copy);
                commit(next);
              }}
              onMove={(dir) => move(i, dir)}
            />
          </div>
        ))
      )}
    </div>
  );
}
