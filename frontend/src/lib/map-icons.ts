import L from 'leaflet';
import { CATEGORY_COLORS } from '@/lib/constants';
import type { PublicReport, ReportCategory } from '@/types/api';

const ICONS: Record<string, string> = {
  WATERLOGGING: '🌊',
  WATER_LEAKAGE: '💧',
  BLOCKED_DRAIN: '🛠',
  WATER_SHORTAGE: '🚰',
  OTHER: '•',
  RESOLVED: '✓',
  RAIN: '☔',
  SHOP: '🏪',
  NGO: '🏛',
  TANKER: '🚛',
};

export function pinIcon(color: string, glyph: string, shape: 'circle' | 'square' | 'diamond' = 'circle') {
  const radius = shape === 'circle' ? '999px' : shape === 'diamond' ? '6px' : '8px';
  const rotate = shape === 'diamond' ? 'transform:rotate(45deg);' : '';
  const innerRotate = shape === 'diamond' ? 'transform:rotate(-45deg);' : '';
  return L.divIcon({
    className: '',
    html: `<span style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:${radius};background:${color};border:2px solid #fff;box-shadow:0 8px 18px ${color}55;${rotate}"><span style="font-size:13px;line-height:1;${innerRotate}">${glyph}</span></span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

export function reportMarkerIcon(report: PublicReport) {
  if (report.status === 'RESOLVED') return pinIcon('#16a34a', ICONS.RESOLVED);
  const color = CATEGORY_COLORS[report.category] || '#64748b';
  return pinIcon(color, ICONS[report.category] || '•');
}

export function categoryMarkerIcon(category?: string, status?: string) {
  if (status === 'RESOLVED') return pinIcon('#16a34a', ICONS.RESOLVED);
  const color = category && category in CATEGORY_COLORS ? CATEGORY_COLORS[category as ReportCategory] : '#1d6f8a';
  return pinIcon(color, (category && ICONS[category]) || '•');
}

export const rainMarkerIcon = () => pinIcon('#eab308', ICONS.RAIN);
export const shopMarkerIcon = () => pinIcon('#0f766e', ICONS.SHOP, 'square');
export const ngoMarkerIcon = () => pinIcon('#1d4ed8', ICONS.NGO, 'square');
export const tankerMarkerIcon = () => pinIcon('#0e7490', ICONS.TANKER, 'diamond');
