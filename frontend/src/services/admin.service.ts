import { api, unwrap, unwrapWithMeta } from './api';
import type {
  AnalyticsSummary,
  MapReport,
  Report,
  ReportCategory,
  ReportDetail,
  ReportPriority,
  ReportStatus,
  User,
} from '@/types/api';

export const adminService = {
  reports(params?: Record<string, string | number | undefined>) {
    return unwrapWithMeta<Report[]>(api.get('/admin/reports', { params }));
  },
  report(id: string) {
    return unwrap<ReportDetail>(api.get(`/admin/reports/${id}`));
  },
  review(
    id: string,
    payload: {
      category?: ReportCategory;
      priority?: ReportPriority;
      adminNotes?: string;
      acceptAiSuggestion?: boolean;
      requestInformation?: boolean;
      reason?: string;
    }
  ) {
    return unwrap<ReportDetail>(api.patch(`/admin/reports/${id}/review`, payload));
  },
  updateStatus(id: string, payload: { status: ReportStatus; reason: string; duplicateOf?: string }) {
    return unwrap<ReportDetail>(api.patch(`/admin/reports/${id}/status`, payload));
  },
  assign(id: string, payload: { workerId: string; notes?: string; reason?: string }) {
    return unwrap<ReportDetail>(api.post(`/admin/reports/${id}/assign`, payload));
  },
  reanalyze(id: string) {
    return unwrap(api.post(`/admin/reports/${id}/reanalyze`));
  },
  map(params?: Record<string, string | undefined>) {
    return unwrap<MapReport[]>(api.get('/admin/map', { params }));
  },
  analytics() {
    return unwrap<AnalyticsSummary>(api.get('/admin/analytics/summary'));
  },
};

export const usersService = {
  list(params?: { role?: string; page?: number; limit?: number }) {
    return unwrapWithMeta<User[]>(api.get('/users', { params }));
  },
  fieldWorkers() {
    return unwrap<User[]>(api.get('/users/field-workers'));
  },
  createStaff(payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    role: 'FIELD_WORKER' | 'ADMIN';
  }) {
    return unwrap<User>(api.post('/users', payload));
  },
};
