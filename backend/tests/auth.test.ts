import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app, createUser, login } from './helpers';
import { UserRole } from '../src/types/enums';
import { env } from '../src/config/env';

describe('Authentication', () => {
  it('registers a citizen and returns a token without exposing the password hash', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Ayesha Khan',
      email: 'ayesha@example.com',
      password: 'Citizen@123',
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toBeDefined();
    expect(response.body.data.user.role).toBe(UserRole.CITIZEN);
    expect(response.body.data.user.passwordHash).toBeUndefined();
  });

  it('rejects invalid registration payloads', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('logs in with valid credentials and rejects invalid passwords', async () => {
    await createUser({
      name: 'Citizen',
      email: 'c@example.com',
      password: 'Citizen@123',
      role: UserRole.CITIZEN,
    });

    const ok = await request(app).post('/api/auth/login').send({
      email: 'c@example.com',
      password: 'Citizen@123',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toBeDefined();

    const bad = await request(app).post('/api/auth/login').send({
      email: 'c@example.com',
      password: 'WrongPass1',
    });
    expect(bad.status).toBe(401);
  });

  it('returns the current user for a valid token and rejects expired tokens', async () => {
    const user = await createUser({
      name: 'Citizen',
      email: 'me@example.com',
      password: 'Citizen@123',
      role: UserRole.CITIZEN,
    });
    const token = await login('me@example.com', 'Citizen@123');

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe('me@example.com');

    const expired = jwt.sign({ sub: user.id, email: user.email, role: user.role }, env.JWT_SECRET, {
      expiresIn: -10,
    });
    const expiredRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.message).toMatch(/expired/i);
  });
});
