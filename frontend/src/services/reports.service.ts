import { api, unwrap, unwrapWithMeta } from './api';
import type {
  AIAnalysis,
  PublicReport,
  PublicStats,
  Report,
  ReportCategory,
  ReportDetail,
  ReportStatus,
  WeatherSnapshot,
} from '@/types/api';

export const reportsService = {
  create(form: FormData, onProgress?: (percent: number) => void) {
    return unwrap<ReportDetail>(
      api.post('/reports', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (event) => {
          if (!onProgress || !event.total) return;
          onProgress(Math.round((event.loaded / event.total) * 100));
        },
      })
    );
  },
  mine(params?: { status?: ReportStatus; page?: number; limit?: number }) {
    return unwrapWithMeta<Report[]>(api.get('/reports/mine', { params }));
  },
  async mineAll(status?: ReportStatus) {
    const first = await this.mine({ status, page: 1, limit: 50 });
    const items = [...first.data];
    const totalPages = first.meta?.totalPages ?? 1;
    for (let page = 2; page <= totalPages; page += 1) {
      const next = await this.mine({ status, page, limit: 50 });
      items.push(...next.data);
    }
    return items;
  },
  detail(id: string) {
    return unwrap<ReportDetail>(api.get(`/reports/${id}`));
  },
  addInformation(id: string, form: FormData) {
    return unwrap<ReportDetail>(
      api.post(`/reports/${id}/information`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
  },
  analysis(id: string) {
    return unwrap<AIAnalysis>(api.get(`/reports/${id}/analysis`));
  },
  weather(id: string) {
    return unwrap<WeatherSnapshot>(api.get(`/reports/${id}/weather`));
  },
  publicList(params?: Record<string, string | number | undefined>) {
    return unwrapWithMeta<PublicReport[]>(api.get('/public/reports', { params }));
  },
  publicStats() {
    return unwrap<PublicStats>(api.get('/public/stats'));
  },
  nearby(params: Record<string, string | number | undefined>) {
    return unwrap<unknown[]>(api.get('/reports/nearby', { params }));
  },
};

export type CreateReportFields = {
  category: ReportCategory;
  description: string;
  latitude: number;
  longitude: number;
  landmark?: string;
};
