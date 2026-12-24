import mongoose from 'mongoose';
import request from 'supertest';
import { app } from './helpers';
import { getDatabaseState } from '../src/config/db';

describe('Database and health', () => {
  it('connects to MongoDB for tests', () => {
    expect(mongoose.connection.readyState).toBe(1);
    expect(getDatabaseState()).toBe('connected');
  });

  it('exposes a health endpoint', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.data.database).toBe('connected');
  });
});
