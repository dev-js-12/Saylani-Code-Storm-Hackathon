import request from 'supertest';
import { app, authHeader, createUser, login } from './helpers';
import { UserRole } from '../src/types/enums';
import { parseGeminiResult, heuristicFallback } from '../src/services/gemini.service';
import { fetchWeatherForecast as mockedForecast } from '../src/services/weather.service';
import { analyzeReportWithGemini } from '../src/services/gemini.service';

describe('AI and weather integrations', () => {
  it('parses structured Gemini JSON and flags low-confidence results for review', () => {
    const parsed = parseGeminiResult(
      JSON.stringify({
        suggestedCategory: 'BLOCKED_DRAIN',
        summary: 'Debris is blocking a roadside drain.',
        suggestedPriority: 'HIGH',
        confidence: 0.55,
        reviewRequired: false,
        visibleEvidence: ['debris in drain'],
        extractedDetails: { impact: 'street flooding risk' },
      })
    );
    expect(parsed.suggestedCategory).toBe('BLOCKED_DRAIN');
    expect(parsed.reviewRequired).toBe(true);
  });

  it('rejects malformed Gemini output', () => {
    expect(() => parseGeminiResult('not json')).toThrow();
  });

  it('provides a heuristic fallback that still requires human review', () => {
    const fallback = heuristicFallback({
      category: 'OTHER',
      description: 'Water problem near the shop',
    });
    expect(fallback.reviewRequired).toBe(true);
    expect(fallback.confidence).toBeLessThan(0.5);
  });

  it('stores a fallback analysis when Gemini fails', async () => {
    (analyzeReportWithGemini as jest.Mock).mockRejectedValueOnce(new Error('quota exceeded'));

    await createUser({
      name: 'Citizen',
      email: 'citizen@example.com',
      password: 'Citizen@123',
      role: UserRole.CITIZEN,
    });
    const token = await login('citizen@example.com', 'Citizen@123');
    const response = await request(app).post('/api/reports').set(authHeader(token)).send({
      category: 'WATER_SHORTAGE',
      description: 'No water supply in our street since yesterday morning.',
      latitude: 24.86,
      longitude: 67.01,
    });

    expect(response.status).toBe(201);
    expect(response.body.data.analysis.fallbackUsed).toBe(true);
    expect(response.body.data.analysis.reviewRequired).toBe(true);
    expect(response.body.data.analysis.errorMessage).toMatch(/quota/i);
  });

  it('rejects invalid weather coordinates', async () => {
    await createUser({
      name: 'Citizen',
      email: 'citizen@example.com',
      password: 'Citizen@123',
      role: UserRole.CITIZEN,
    });
    const token = await login('citizen@example.com', 'Citizen@123');
    const response = await request(app)
      .get('/api/weather/forecast')
      .query({ latitude: 120, longitude: 67 })
      .set(authHeader(token));
    expect(response.status).toBe(400);
  });

  it('returns mocked weather forecast context for valid coordinates', async () => {
    await createUser({
      name: 'Citizen',
      email: 'citizen@example.com',
      password: 'Citizen@123',
      role: UserRole.CITIZEN,
    });
    const token = await login('citizen@example.com', 'Citizen@123');
    const response = await request(app)
      .get('/api/weather/forecast')
      .query({ latitude: 24.86, longitude: 67.01 })
      .set(authHeader(token));
    expect(response.status).toBe(200);
    expect(response.body.data.provider).toBe('open-meteo');
    expect(mockedForecast).toHaveBeenCalled();
  });

  it('returns public weather forecast context without authentication', async () => {
    const response = await request(app)
      .get('/api/public/weather')
      .query({ latitude: 24.86, longitude: 67.01 });
    expect(response.status).toBe(200);
    expect(response.body.data.provider).toBe('open-meteo');
    expect(response.body.data.disclaimer).toMatch(/do not prove/i);
  });
});
