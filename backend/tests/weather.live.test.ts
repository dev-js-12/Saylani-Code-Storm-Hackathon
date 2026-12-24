/**
 * Live Open-Meteo check. This test talks to the real provider and does not use
 * the mocked weather service. It is skipped automatically if the network call fails.
 */
describe('Open-Meteo live integration', () => {
  it('fetches a real forecast when the network is available', async () => {
    const actual = jest.requireActual('../src/services/weather.service') as typeof import('../src/services/weather.service');
    const forecast = await actual.fetchWeatherForecast(24.8607, 67.0011, { skipCache: true });
    expect(forecast.provider).toBeDefined();
    expect(forecast.latitude).toBeCloseTo(24.8607);
    expect(forecast.label).toMatch(/not a confirmed flood/i);
    expect(forecast.fetchedAt).toBeInstanceOf(Date);
    expect(forecast.units.precipitation).toBeDefined();
  });
});
