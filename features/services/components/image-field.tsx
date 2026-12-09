'use client';

import { useState } from 'react';
import { ImageIcon, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MediaPickerDialog } from '@/features/media/components/media-picker-dialog';
import type { MediaAsset } from '@/types/media';
import type { ServiceImage, ServiceImageInput } from '@/types/services';

function publicIdFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean);
    const uploadIdx = parts.indexOf('upload');
    if (uploadIdx === -1) return '';
    // strip version segment (v1234567890) if present
    const rest = parts.slice(uploadIdx + 1).filter((p) => !/^v\d+$/.test(p));
    return rest.join('/').replace(/\.[^.]+$/, '');
  } catch {
    return '';
  }
}

function toServiceImage(media: MediaAsset): ServiceImage {
  const secureUrl = media.secureUrl ?? '';
  return {
    provider: 'cloudinary',
    publicId: media.publicId || publicIdFromUrl(secureUrl),
    secureUrl,
    width: media.width ?? undefined,
    height: media.height ?? undefined,
    format: media.extension || undefined,
    bytes: media.sizeBytes,
  };
}

function previewUrl(value: ServiceImageInput): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value.secureUrl || '';
}

interface ImageFieldProps {
  id: string;
  label: string;
  value: ServiceImageInput;
  onChange: (value: ServiceImageInput) => void;
  hint?: string;
  aspect?: 'video' | 'square';
}

export function ImageField({ id, label, value, onChange, hint, aspect = 'video' }: ImageFieldProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const url = previewUrl(value);

  return (
    <div>
      <span className="mb-1.5 block text-xs font-medium text-ink">{label}</span>
      <div className="flex items-start gap-3">
        <div
          className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-surface-2 ${
            aspect === 'square' ? 'size-20' : 'aspect-video w-32'
          }`}
        >
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImageIcon className="size-5 text-ink-subtle" aria-hidden />
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex gap-1.5">
            <Button type="button" variant="secondary" size="sm" onClick={() => setPickerOpen(true)}>
              <Upload className="size-3.5" aria-hidden />
              {url ? 'Change' : 'Upload / Choose'}
            </Button>
            {url ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onChange(null)}
                aria-label={`Remove ${label}`}
              >
                <Trash2 className="size-3.5" aria-hidden />
              </Button>
            ) : null}
          </div>
          {hint ? <p className="text-[11px] text-ink-subtle">{hint}</p> : null}
        </div>
      </div>
      {pickerOpen ? (
        <MediaPickerDialog
          title={label}
          category="other"
          onClose={() => setPickerOpen(false)}
          onSelect={(media) => {
            const first = media[0];
            if (first) onChange(toServiceImage(first));
          }}
        />
      ) : null}
    </div>
  );
}
