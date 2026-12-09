import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(val: number | string | null | undefined): string {
  const num = typeof val === 'string' ? parseFloat(val) : Number(val || 0);
  // Non-breaking space keeps the rupee sign on the same line as the amount
  if (isNaN(num)) return '₹\u00A00.00';
  return '₹\u00A0' + num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatDateStr(dateStr?: string | Date | null): string {
  if (!dateStr) return '—';
  try {
    const d = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr;
    return format(d, 'dd MMM yyyy');
  } catch (e) {
    return String(dateStr);
  }
}

const ACRONYMS = new Set(['UPI', 'NEFT', 'RTGS', 'IMPS', 'QR']);

// 'PARTIALLY_PAID' -> 'Partially Paid', 'BANK_TRANSFER' -> 'Bank Transfer', 'UPI' stays 'UPI'
export function formatEnum(value?: string | null): string {
  if (!value) return '—';
  return value
    .split('_')
    .map((w) => (ACRONYMS.has(w.toUpperCase()) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ');
}

// Compact axis labels: 1500 -> '₹1.5k', 100000 -> '₹1L'
export function formatCompactINR(val: number): string {
  if (val >= 100000) return `₹${+(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${+(val / 1000).toFixed(1)}k`;
  return `₹${val}`;
}
