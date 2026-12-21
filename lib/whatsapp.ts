/**
 * Normalizes a phone number for WhatsApp `wa.me` links.
 * Strips non-digits; if it's a 10-digit Indian mobile number, prepends `91`.
 * Returns `null` if the input doesn't look like a valid phone number.
 */
export function normalizeWhatsappNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return null;
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

/** Builds a `https://wa.me/...` URL with an optional pre-filled message. */
export function buildWhatsappUrl(phone: string | null | undefined, message?: string): string | null {
  const normalized = normalizeWhatsappNumber(phone);
  if (!normalized) return null;
  const base = `https://wa.me/${normalized}`;
  if (!message?.trim()) return base;
  return `${base}?text=${encodeURIComponent(message.trim())}`;
}
