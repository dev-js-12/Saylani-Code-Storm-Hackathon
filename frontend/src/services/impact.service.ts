import { api, unwrap, unwrapWithMeta } from './api';

export const impactService = {
  projects(params?: Record<string, string | number | undefined>) {
    return unwrapWithMeta<Array<Record<string, unknown>>>(api.get('/public/projects', { params }));
  },
  project(id: string) {
    return unwrap<Record<string, unknown>>(api.get(`/public/projects/${id}`));
  },
  tankers(params?: Record<string, string | number | undefined>) {
    return unwrap<Array<Record<string, unknown>>>(api.get('/public/tankers', { params }));
  },
  tanker(id: string) {
    return unwrap<Record<string, unknown>>(api.get(`/public/tankers/${id}`));
  },
  planRoute(payload: { latitude: number; longitude: number; destLatitude: number; destLongitude: number }) {
    return unwrap<{
      disclaimer: string;
      start: { latitude: number; longitude: number };
      end: { latitude: number; longitude: number };
      routes: Array<{
        id: string;
        label: string;
        distanceMeters: number;
        durationSeconds: number;
        risk: string;
        riskLabel: string;
        geometry: Array<{ latitude: number; longitude: number }>;
        hazards: Array<Record<string, unknown>>;
      }>;
    }>(api.post('/public/routes/plan', payload));
  },
};

export const businessService = {
  dashboard() {
    return unwrap<Record<string, unknown>>(api.get('/business/dashboard'));
  },
  projects(params?: Record<string, string | number | undefined>) {
    return unwrapWithMeta<Array<Record<string, unknown>>>(api.get('/business/projects', { params }));
  },
  project(id: string) {
    return unwrap<Record<string, unknown>>(api.get(`/business/projects/${id}`));
  },
  sponsorships() {
    return unwrap<Array<Record<string, unknown>>>(api.get('/business/sponsorships'));
  },
  offer(payload: { projectId: string; amountProposed: number; message: string }) {
    return unwrap(api.post('/business/sponsorships', payload));
  },
  updateProfile(payload: FormData) {
    return unwrap(api.patch('/business/profile', payload));
  },
};

export const ngoProjectService = {
  projects() {
    return unwrap<Array<Record<string, unknown>>>(api.get('/ngo/projects'));
  },
  create(payload: FormData) {
    return unwrap(api.post('/ngo/projects', payload));
  },
  update(id: string, payload: FormData) {
    return unwrap(api.patch(`/ngo/projects/${id}`, payload));
  },
  submit(id: string) {
    return unwrap(api.post(`/ngo/projects/${id}/submit`));
  },
  sponsorships() {
    return unwrap<Array<Record<string, unknown>>>(api.get('/ngo/sponsorships'));
  },
  respond(id: string, payload: { action: 'ACCEPT' | 'DECLINE' | 'DISCUSS'; response?: string }) {
    return unwrap(api.post(`/ngo/sponsorships/${id}/respond`, payload));
  },
  receipt(id: string, payload: FormData) {
    return unwrap(api.post(`/ngo/sponsorships/${id}/receipt`, payload));
  },
};

export const tankerService = {
  dashboard() {
    return unwrap<Record<string, unknown>>(api.get('/tanker/dashboard'));
  },
  vehicles() {
    return unwrap<Array<Record<string, unknown>>>(api.get('/tanker/vehicles'));
  },
  addVehicle(payload: FormData) {
    return unwrap(api.post('/tanker/vehicles', payload));
  },
  updateVehicle(id: string, payload: Record<string, unknown>) {
    return unwrap(api.patch(`/tanker/vehicles/${id}`, payload));
  },
  bookings() {
    return unwrap<Array<Record<string, unknown>>>(api.get('/tanker/bookings'));
  },
  respond(id: string, payload: { action: 'ACCEPT' | 'REJECT'; vehicleId?: string }) {
    return unwrap(api.post(`/tanker/bookings/${id}/respond`, payload));
  },
  updateBooking(id: string, payload: FormData) {
    return unwrap(api.patch(`/tanker/bookings/${id}`, payload));
  },
  updateProfile(payload: Record<string, unknown>) {
    return unwrap(api.patch('/tanker/profile', payload));
  },
  citizenBookings() {
    return unwrap<Array<Record<string, unknown>>>(api.get('/citizen/tankers/bookings'));
  },
  book(payload: Record<string, unknown>) {
    return unwrap(api.post('/citizen/tankers/bookings', payload));
  },
  confirm(id: string, payload: { rating?: number; complaint?: string }) {
    return unwrap(api.post(`/citizen/tankers/bookings/${id}/confirm`, payload));
  },
};

export const adminImpactService = {
  projects() {
    return unwrapWithMeta<Array<Record<string, unknown>>>(api.get('/admin/projects'));
  },
  reviewProject(id: string, payload: { status: string; notes?: string }) {
    return unwrap(api.patch(`/admin/projects/${id}/review`, payload));
  },
  sponsorships() {
    return unwrapWithMeta<Array<Record<string, unknown>>>(api.get('/admin/sponsorships'));
  },
  reviewSponsorship(id: string, payload: { status: 'APPROVED' | 'REJECTED'; notes?: string; recognitionApproved?: boolean }) {
    return unwrap(api.patch(`/admin/sponsorships/${id}/review`, payload));
  },
  tankers() {
    return unwrapWithMeta<Array<Record<string, unknown>>>(api.get('/admin/tankers'));
  },
  reviewTanker(id: string, payload: { status: string; notes?: string }) {
    return unwrap(api.patch(`/admin/tankers/${id}/review`, payload));
  },
};
