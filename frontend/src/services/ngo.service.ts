import { api, unwrap, unwrapWithMeta } from './api';

export const ngoService = {
  publicList(params?: Record<string, string | undefined>) {
    return unwrap<Array<Record<string, unknown>>>(api.get('/public/ngos', { params }));
  },
  publicProfile(slug: string) {
    return unwrap<Record<string, unknown>>(api.get(`/public/ngos/${slug}`));
  },
  previewInvitation(token: string) {
    return unwrap<{ organizationName: string; contactEmail: string; expiresAt: string; status: string }>(
      api.get(`/public/ngo-invitations/${token}`)
    );
  },
  register(token: string, payload: FormData) {
    return unwrap<{ user: unknown; token: string }>(api.post(`/public/ngo-invitations/${token}/register`, payload));
  },
  dashboard() {
    return unwrap<Record<string, unknown>>(api.get('/ngo/dashboard'));
  },
  availableReports() {
    return unwrap<Array<Record<string, unknown>>>(api.get('/ngo/available-reports'));
  },
  assignedReports() {
    return unwrap<Array<Record<string, unknown>>>(api.get('/ngo/assigned-reports'));
  },
  report(id: string) {
    return unwrap<Record<string, unknown>>(api.get(`/ngo/reports/${id}`));
  },
  respond(id: string, payload: { action: 'ACCEPT' | 'DECLINE'; note?: string }) {
    return unwrap(api.post(`/ngo/reports/${id}/respond`, payload));
  },
  updateParticipation(id: string, payload: { status: string; note?: string }) {
    return unwrap(api.patch(`/ngo/reports/${id}/participation`, payload));
  },
  organization() {
    return unwrap<Record<string, unknown>>(api.get('/ngo/organization'));
  },
  updateOrganization(payload: FormData | Record<string, unknown>) {
    return unwrap(api.patch('/ngo/organization', payload));
  },
  donation() {
    return unwrap<Record<string, unknown> | null>(api.get('/ngo/donation'));
  },
  saveDonation(payload: Record<string, unknown>) {
    return unwrap(api.put('/ngo/donation', payload));
  },
  activities() {
    return unwrap<Array<Record<string, unknown>>>(api.get('/ngo/activities'));
  },
  createActivity(payload: { reportId: string; title: string; description: string }) {
    return unwrap(api.post('/ngo/activities', payload));
  },
  updateActivity(id: string, payload: FormData) {
    return unwrap(api.patch(`/ngo/activities/${id}`, payload));
  },
  adminList(params?: Record<string, string | number | undefined>) {
    return unwrapWithMeta<Array<Record<string, unknown>>>(api.get('/admin/ngos', { params }));
  },
  adminGet(id: string) {
    return unwrap<Record<string, unknown>>(api.get(`/admin/ngos/${id}`));
  },
  adminReview(id: string, payload: { status: string; notes?: string }) {
    return unwrap(api.patch(`/admin/ngos/${id}/review`, payload));
  },
  adminReviewDonation(id: string, payload: { status: string; notes?: string }) {
    return unwrap(api.patch(`/admin/ngos/${id}/donation`, payload));
  },
  createInvitation(payload: { organizationName: string; contactEmail: string; expiresInDays?: number }) {
    return unwrap<{ inviteUrl: string; token: string; invitation: Record<string, unknown> }>(
      api.post('/admin/ngos/invitations', payload)
    );
  },
  invitations(params?: Record<string, string | number | undefined>) {
    return unwrapWithMeta<Array<Record<string, unknown>>>(api.get('/admin/ngos/invitations', { params }));
  },
  revokeInvitation(id: string) {
    return unwrap(api.post(`/admin/ngos/invitations/${id}/revoke`));
  },
  shareReport(reportId: string, payload: { ngoIds: string[]; instructions?: string }) {
    return unwrap(api.post(`/admin/ngos/reports/${reportId}/share`, payload));
  },
  reviewActivity(id: string, payload: { status: string; feedback?: string }) {
    return unwrap(api.patch(`/admin/ngos/activities/${id}/review`, payload));
  },
};
