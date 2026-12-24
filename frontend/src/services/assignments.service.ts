import { api, unwrap, unwrapWithMeta } from './api';
import type { Assignment, AssignmentStatus, ReportDetail } from '@/types/api';

export interface AssignmentDetail extends ReportDetail {
  assignment: Assignment;
}

export const assignmentsService = {
  list(params?: { status?: AssignmentStatus; page?: number; limit?: number }) {
    return unwrapWithMeta<Assignment[]>(api.get('/field-worker/assignments', { params }));
  },
  async listAll(status?: AssignmentStatus) {
    const first = await this.list({ status, page: 1, limit: 50 });
    const items = [...first.data];
    const totalPages = first.meta?.totalPages ?? 1;
    for (let page = 2; page <= totalPages; page += 1) {
      const next = await this.list({ status, page, limit: 50 });
      items.push(...next.data);
    }
    return items;
  },
  detail(id: string) {
    return unwrap<AssignmentDetail>(api.get(`/field-worker/assignments/${id}`));
  },
  updateStatus(id: string, status: 'ACCEPTED' | 'IN_PROGRESS', reason: string) {
    return unwrap<AssignmentDetail>(api.patch(`/field-worker/assignments/${id}/status`, { status, reason }));
  },
  addNote(id: string, note: string) {
    return unwrap<Assignment>(api.post(`/field-worker/assignments/${id}/notes`, { note }));
  },
  uploadEvidence(id: string, kind: 'before' | 'after', file: File) {
    const form = new FormData();
    form.append('image', file);
    return unwrap<Assignment>(
      api.post(`/field-worker/assignments/${id}/evidence`, form, {
        params: { kind },
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
  },
  complete(id: string, completionReport: string) {
    return unwrap<AssignmentDetail>(
      api.post(`/field-worker/assignments/${id}/complete`, { completionReport })
    );
  },
};
