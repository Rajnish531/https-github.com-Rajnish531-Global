/**
 * Shared contact link & client-side form validation helpers.
 * Prevents broken links for unconfigured admin placeholders (e.g. "[Add Verified ...]").
 */

export function isPlaceholderValue(val?: string | null): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  return trimmed.startsWith('[') && trimmed.endsWith(']');
}

export function getMailtoHref(email?: string | null, subject?: string): string | null {
  if (isPlaceholderValue(email)) return null;
  const clean = email!.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return null;
  return subject ? `mailto:${clean}?subject=${encodeURIComponent(subject)}` : `mailto:${clean}`;
}

export function getTelHref(phone?: string | null): string | null {
  if (isPlaceholderValue(phone)) return null;
  const cleaned = phone!.replace(/[^\d+]/g, '');
  if (cleaned.replace(/\D/g, '').length < 7) return null;
  return `tel:${cleaned}`;
}

export function getWhatsAppHref(whatsapp?: string | null, message?: string): string | null {
  if (isPlaceholderValue(whatsapp)) return null;
  const digits = whatsapp!.replace(/[^\d]/g, '');
  if (digits.length < 7) return null;
  return message
    ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
    : `https://wa.me/${digits}`;
}

export function getVideoCallHref(url?: string | null): string | null {
  if (isPlaceholderValue(url)) return null;
  const trimmed = url!.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

export function isValidEmailAddress(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhoneNumber(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}
