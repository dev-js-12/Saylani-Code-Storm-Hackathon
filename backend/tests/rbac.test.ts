import request from 'supertest';
import { app, authHeader, createUser, login } from './helpers';
import { UserRole } from '../src/types/enums';

describe('Role-based access control', () => {
  it('prevents citizens from accessing admin routes', async () => {
    await createUser({
      name: 'Citizen',
      email: 'citizen@example.com',
      password: 'Citizen@123',
      role: UserRole.CITIZEN,
    });
    const token = await login('citizen@example.com', 'Citizen@123');

    const response = await request(app).get('/api/admin/reports').set(authHeader(token));
    expect(response.status).toBe(403);
  });

  it('prevents field workers from accessing admin analytics', async () => {
    await createUser({
      name: 'Worker',
      email: 'worker@example.com',
      password: 'Worker@123',
      role: UserRole.FIELD_WORKER,
    });
    const token = await login('worker@example.com', 'Worker@123');

    const response = await request(app).get('/api/admin/analytics/summary').set(authHeader(token));
    expect(response.status).toBe(403);
  });

  it('requires authentication for protected routes', async () => {
    const response = await request(app).get('/api/reports/mine');
    expect(response.status).toBe(401);
  });

  it('allows admins to list users and field workers', async () => {
    await createUser({
      name: 'Admin',
      email: 'admin@example.com',
      password: 'Admin@123',
      role: UserRole.ADMIN,
    });
    const token = await login('admin@example.com', 'Admin@123');
    const response = await request(app).get('/api/users/field-workers').set(authHeader(token));
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
  });
});
