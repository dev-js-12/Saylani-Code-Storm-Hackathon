import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../src/app';
import { User } from '../src/models/User';
import { UserRole } from '../src/types/enums';

export const app = createApp();

export async function createUser(params: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}) {
  const passwordHash = await bcrypt.hash(params.password, 10);
  return User.create({
    name: params.name,
    email: params.email,
    passwordHash,
    role: params.role,
  });
}

export async function login(email: string, password: string) {
  const response = await request(app).post('/api/auth/login').send({ email, password });
  return response.body.data.token as string;
}

export function authHeader(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export const sampleReport = {
  category: 'WATERLOGGING',
  description: 'Rainwater is collecting outside the school entrance after overnight rain.',
  latitude: 24.8607,
  longitude: 67.0011,
  landmark: 'School gate',
};
