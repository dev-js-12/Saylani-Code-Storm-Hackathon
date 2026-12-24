import request from 'supertest';
import { app, authHeader, createUser, login, sampleReport } from './helpers';
import { UserRole } from '../src/types/enums';
import { uploadImageBuffer } from '../src/services/cloudinary.service';

describe('Citizen reports', () => {
  let citizenToken: string;
  let otherToken: string;
  let adminToken: string;

  beforeEach(async () => {
    await createUser({
      name: 'Citizen One',
      email: 'one@example.com',
      password: 'Citizen@123',
      role: UserRole.CITIZEN,
    });
    await createUser({
      name: 'Citizen Two',
      email: 'two@example.com',
      password: 'Citizen@123',
      role: UserRole.CITIZEN,
    });
    await createUser({
      name: 'Admin',
      email: 'admin@example.com',
      password: 'Admin@123',
      role: UserRole.ADMIN,
    });
    citizenToken = await login('one@example.com', 'Citizen@123');
    otherToken = await login('two@example.com', 'Citizen@123');
    adminToken = await login('admin@example.com', 'Admin@123');
  });

  it('creates a report with AI suggestions and weather context', async () => {
    const response = await request(app)
      .post('/api/reports')
      .set(authHeader(citizenToken))
      .send(sampleReport);

    expect(response.status).toBe(201);
    expect(response.body.data.report.referenceCode).toMatch(/^WW-/);
    expect(response.body.data.report.status).toBe('SUBMITTED');
    expect(response.body.data.analysis.suggestedCategory).toBe('WATERLOGGING');
    expect(response.body.data.analysis.reviewRequired).toBe(true);
    expect(response.body.data.weather.provider).toBe('open-meteo');
    expect(response.body.data.weather.label).toMatch(/not a confirmed flood/i);
    expect(response.body.data.report.category).toBe('WATERLOGGING');
  });

  it('rejects reports with missing GPS coordinates', async () => {
    const response = await request(app)
      .post('/api/reports')
      .set(authHeader(citizenToken))
      .send({
        category: 'WATER_LEAKAGE',
        description: 'A pipe is leaking near the market road for two days.',
      });
    expect(response.status).toBe(400);
  });

  it('rejects oversized or invalid image uploads', async () => {
    const invalidType = await request(app)
      .post('/api/reports')
      .set(authHeader(citizenToken))
      .field('category', 'WATER_LEAKAGE')
      .field('description', 'A pipe is leaking near the market road for two days.')
      .field('latitude', '24.86')
      .field('longitude', '67.00')
      .attach('image', Buffer.from('not-an-image'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      });
    expect(invalidType.status).toBe(400);

    const huge = Buffer.alloc(6 * 1024 * 1024, 1);
    const oversized = await request(app)
      .post('/api/reports')
      .set(authHeader(citizenToken))
      .field('category', 'WATER_LEAKAGE')
      .field('description', 'A pipe is leaking near the market road for two days.')
      .field('latitude', '24.86')
      .field('longitude', '67.00')
      .attach('image', huge, { filename: 'big.jpg', contentType: 'image/jpeg' });
    expect(oversized.status).toBe(400);
  });

  it('uploads a valid image through the mocked storage service', async () => {
    const jpeg = Buffer.from(
      '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
      'base64'
    );

    const response = await request(app)
      .post('/api/reports')
      .set(authHeader(citizenToken))
      .field('category', 'WATERLOGGING')
      .field('description', sampleReport.description)
      .field('latitude', String(sampleReport.latitude))
      .field('longitude', String(sampleReport.longitude))
      .attach('image', jpeg, { filename: 'issue.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(201);
    expect(uploadImageBuffer).toHaveBeenCalled();
    expect(response.body.data.report.imageUrl).toContain('cloudinary');
  });

  it('lets a citizen list and view only their own reports', async () => {
    const created = await request(app)
      .post('/api/reports')
      .set(authHeader(citizenToken))
      .send(sampleReport);
    const reportId = created.body.data.report._id;

    const mine = await request(app).get('/api/reports/mine').set(authHeader(citizenToken));
    expect(mine.status).toBe(200);
    expect(mine.body.data).toHaveLength(1);

    const own = await request(app).get(`/api/reports/${reportId}`).set(authHeader(citizenToken));
    expect(own.status).toBe(200);

    const forbidden = await request(app).get(`/api/reports/${reportId}`).set(authHeader(otherToken));
    expect(forbidden.status).toBe(403);

    const adminView = await request(app).get(`/api/reports/${reportId}`).set(authHeader(adminToken));
    expect(adminView.status).toBe(200);
  });

  it('returns anonymized public map data without reporter identity', async () => {
    await request(app).post('/api/reports').set(authHeader(citizenToken)).send(sampleReport);
    const response = await request(app).get('/api/public/reports');
    expect(response.status).toBe(200);
    expect(response.body.data[0].referenceCode).toBeDefined();
    expect(response.body.data[0].reporterId).toBeUndefined();
    expect(response.body.data[0].description).toBeUndefined();
    expect(response.body.data[0].adminNotes).toBeUndefined();
  });

  it('returns public community statistics without authentication', async () => {
    await request(app).post('/api/reports').set(authHeader(citizenToken)).send(sampleReport);
    const response = await request(app).get('/api/public/stats');
    expect(response.status).toBe(200);
    expect(response.body.data.totalPublicReports).toBeGreaterThanOrEqual(1);
    expect(response.body.data.byCategory).toBeDefined();
  });

  it('strips MongoDB operator keys from request bodies', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: { $gt: '' }, password: 'Citizen@123' });
    expect(response.status).toBe(400);
  });
});
