import type { ReportCategory, ReportPriority, ReportStatus, UserRole } from '@/types/api';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api';

export const TOKEN_KEY = 'ww_token';
export const ROLE_KEY = 'ww_role';

export const ROLE_HOME: Record<UserRole, string> = {
  CITIZEN: '/citizen/dashboard',
  ADMIN: '/admin/dashboard',
  FIELD_WORKER: '/field-worker/dashboard',
  NGO: '/ngo/dashboard',
  BUSINESS: '/business/dashboard',
  TANKER_PROVIDER: '/tanker/dashboard',
};

export const CATEGORY_LABELS: Record<ReportCategory, string> = {
  WATER_LEAKAGE: 'Water Leakage',
  WATER_SHORTAGE: 'Water Shortage',
  BLOCKED_DRAIN: 'Blocked Drainage',
  WATERLOGGING: 'Waterlogging / Flooding',
  OTHER: 'Other',
};

export const STATUS_LABELS: Record<ReportStatus, string> = {
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under Review',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
  DUPLICATE: 'Duplicate',
};

export const PRIORITY_LABELS: Record<ReportPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
};

export const STATUS_TRANSITIONS: Record<ReportStatus, ReportStatus[]> = {
  SUBMITTED: ['UNDER_REVIEW', 'REJECTED', 'DUPLICATE'],
  UNDER_REVIEW: ['ASSIGNED', 'REJECTED', 'DUPLICATE'],
  ASSIGNED: ['IN_PROGRESS', 'REJECTED', 'DUPLICATE', 'UNDER_REVIEW'],
  IN_PROGRESS: ['RESOLVED', 'REJECTED'],
  RESOLVED: [],
  REJECTED: [],
  DUPLICATE: [],
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as ReportCategory[];
export const STATUSES = Object.keys(STATUS_LABELS) as ReportStatus[];
export const PRIORITIES = Object.keys(PRIORITY_LABELS) as ReportPriority[];

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export const DEFAULT_MAP_CENTER: [number, number] = [24.8607, 67.0011];
export const DEFAULT_MAP_ZOOM = 12;

export const CATEGORY_COLORS: Record<ReportCategory, string> = {
  WATERLOGGING: '#dc2626',
  WATER_LEAKAGE: '#2563eb',
  BLOCKED_DRAIN: '#ea580c',
  WATER_SHORTAGE: '#7c3aed',
  OTHER: '#64748b',
};

export const MAP_LEGEND = [
  { key: 'WATERLOGGING', label: 'Flooding / Waterlogging', color: '#dc2626' },
  { key: 'WATER_LEAKAGE', label: 'Water leakage', color: '#2563eb' },
  { key: 'BLOCKED_DRAIN', label: 'Blocked drainage', color: '#ea580c' },
  { key: 'WATER_SHORTAGE', label: 'Water shortage', color: '#7c3aed' },
  { key: 'RAIN', label: 'High rainfall / Rain alert', color: '#eab308' },
  { key: 'RESOLVED', label: 'Resolved issues', color: '#16a34a' },
] as const;

export const KARACHI_AREAS = [
  { name: 'Karachi', latitude: 24.8607, longitude: 67.0011 },
  { name: 'Clifton', latitude: 24.8138, longitude: 67.03 },
  { name: 'Saddar', latitude: 24.8608, longitude: 67.0104 },
  { name: 'Gulshan-e-Iqbal', latitude: 24.92, longitude: 67.09 },
  { name: 'North Nazimabad', latitude: 24.936, longitude: 67.042 },
  { name: 'Korangi', latitude: 24.838, longitude: 67.12 },
  { name: 'Malir', latitude: 24.893, longitude: 67.192 },
  { name: 'DHA', latitude: 24.805, longitude: 67.055 },
  { name: 'Lyari', latitude: 24.868, longitude: 66.995 },
  { name: 'Orangi Town', latitude: 24.946, longitude: 66.99 },
  { name: 'Shah Faisal Colony', latitude: 24.88, longitude: 67.15 },
  { name: 'Landhi', latitude: 24.84, longitude: 67.19 },
];

export const MAP_TILES = {
  url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
};

export const REPORT_FORM_PATH = '/citizen/report/new';
