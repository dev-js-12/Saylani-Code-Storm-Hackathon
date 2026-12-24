import request from 'supertest';
import { app, authHeader, createUser, login, sampleReport } from './helpers';
import { UserRole } from '../src/types/enums';

describe('Admin and field worker workflow', () => {
  let citizenToken: string;
  let adminToken: string;
  let workerToken: string;
  let otherWorkerToken: string;
  let workerId: string;
  let reportId: string;

  beforeEach(async () => {
    await createUser({
      name: 'Citizen',
      email: 'citizen@example.com',
      password: 'Citizen@123',
      role: UserRole.CITIZEN,
    });
    await createUser({
      name: 'Admin',
      email: 'admin@example.com',
      password: 'Admin@123',
      role: UserRole.ADMIN,
    });
    const worker = await createUser({
      name: 'Worker',
      email: 'worker@example.com',
      password: 'Worker@123',
      role: UserRole.FIELD_WORKER,
    });
    await createUser({
      name: 'Other Worker',
      email: 'other-worker@example.com',
      password: 'Worker@123',
      role: UserRole.FIELD_WORKER,
    });

    citizenToken = await login('citizen@example.com', 'Citizen@123');
    adminToken = await login('admin@example.com', 'Admin@123');
    workerToken = await login('worker@example.com', 'Worker@123');
    otherWorkerToken = await login('other-worker@example.com', 'Worker@123');
    workerId = worker.id;

    const created = await request(app)
      .post('/api/reports')
      .set(authHeader(citizenToken))
      .send(sampleReport);
    reportId = created.body.data.report._id;
  });

  it('runs the review, assignment, progress, completion, and verification flow', async () => {
    const review = await request(app)
      .patch(`/api/admin/reports/${reportId}/review`)
      .set(authHeader(adminToken))
      .send({
        acceptAiSuggestion: true,
        priority: 'HIGH',
        reason: 'Confirmed waterlogging after reviewing AI suggestion',
      });
    expect(review.status).toBe(200);
    expect(review.body.data.report.status).toBe('UNDER_REVIEW');
    expect(review.body.data.analysis.reviewedAt).toBeDefined();

    const assigned = await request(app)
      .post(`/api/admin/reports/${reportId}/assign`)
      .set(authHeader(adminToken))
      .send({ workerId, notes: 'Inspect drainage at school gate' });
    expect(assigned.status).toBe(200);
    expect(assigned.body.data.report.status).toBe('ASSIGNED');
    const assignmentId = assigned.body.data.assignment._id;

    const hidden = await request(app)
      .get(`/api/field-worker/assignments/${assignmentId}`)
      .set(authHeader(otherWorkerToken));
    expect(hidden.status).toBe(403);

    const accepted = await request(app)
      .patch(`/api/field-worker/assignments/${assignmentId}/status`)
      .set(authHeader(workerToken))
      .send({ status: 'ACCEPTED', reason: 'Accepted the assigned inspection' });
    expect(accepted.status).toBe(200);
    expect(accepted.body.data.report.status).toBe('IN_PROGRESS');

    const note = await request(app)
      .post(`/api/field-worker/assignments/${assignmentId}/notes`)
      .set(authHeader(workerToken))
      .send({ note: 'Drain inlet is blocked by debris.' });
    expect(note.status).toBe(200);

    const jpeg = Buffer.from(
      '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
      'base64'
    );
    const evidence = await request(app)
      .post(`/api/field-worker/assignments/${assignmentId}/evidence`)
      .query({ kind: 'after' })
      .set(authHeader(workerToken))
      .attach('image', jpeg, { filename: 'after.jpg', contentType: 'image/jpeg' });
    expect(evidence.status).toBe(200);

    const complete = await request(app)
      .post(`/api/field-worker/assignments/${assignmentId}/complete`)
      .set(authHeader(workerToken))
      .send({ completionReport: 'Cleared debris from the drain and water has receded.' });
    expect(complete.status).toBe(200);
    expect(complete.body.data.report.awaitingAdminVerification).toBe(true);
    expect(complete.body.data.report.status).toBe('IN_PROGRESS');

    const resolved = await request(app)
      .patch(`/api/admin/reports/${reportId}/status`)
      .set(authHeader(adminToken))
      .send({ status: 'RESOLVED', reason: 'Verified after-photo and completion report' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.report.status).toBe('RESOLVED');
    expect(resolved.body.data.statusHistory.length).toBeGreaterThanOrEqual(4);

    const citizenView = await request(app)
      .get(`/api/reports/${reportId}`)
      .set(authHeader(citizenToken));
    expect(citizenView.status).toBe(200);
    expect(citizenView.body.data.report.status).toBe('RESOLVED');
  });

  it('rejects illegal status jumps and records duplicate handling', async () => {
    const jump = await request(app)
      .patch(`/api/admin/reports/${reportId}/status`)
      .set(authHeader(adminToken))
      .send({ status: 'RESOLVED', reason: 'Trying to skip the workflow' });
    expect(jump.status).toBe(400);

    const second = await request(app)
      .post('/api/reports')
      .set(authHeader(citizenToken))
      .send({
        ...sampleReport,
        description: 'Standing water still present at the same school entrance this morning.',
      });
    const secondId = second.body.data.report._id;
    expect(second.body.data.analysis.duplicateCandidates.length).toBeGreaterThanOrEqual(1);

    await request(app)
      .patch(`/api/admin/reports/${secondId}/review`)
      .set(authHeader(adminToken))
      .send({ reason: 'Reviewing possible duplicate' });

    const duplicate = await request(app)
      .patch(`/api/admin/reports/${secondId}/status`)
      .set(authHeader(adminToken))
      .send({
        status: 'DUPLICATE',
        reason: 'Same location and issue as the earlier school report',
        duplicateOf: reportId,
      });
    expect(duplicate.status).toBe(200);
    expect(duplicate.body.data.report.status).toBe('DUPLICATE');
  });

  it('returns dashboard analytics for admins', async () => {
    const response = await request(app)
      .get('/api/admin/analytics/summary')
      .set(authHeader(adminToken));
    expect(response.status).toBe(200);
    expect(response.body.data.totals.totalReports).toBeGreaterThanOrEqual(1);
    expect(response.body.data.disclaimer).toMatch(/not official/i);
  });
});
