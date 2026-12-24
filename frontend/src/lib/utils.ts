import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getId(entity?: { id?: string; _id?: string } | string | null): string {
  if (!entity) return '';
  if (typeof entity === 'string') return entity;
  return entity.id || entity._id || '';
}

export function formatDate(value?: string | Date | null) {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function reportTitle(report: { landmark?: string; description?: string; referenceCode?: string }) {
  if (report.landmark?.trim()) return report.landmark.trim();
  if (report.description?.trim()) {
    const text = report.description.trim();
    return text.length > 72 ? `${text.slice(0, 72)}…` : text;
  }
  return report.referenceCode || 'Water issue report';
}
