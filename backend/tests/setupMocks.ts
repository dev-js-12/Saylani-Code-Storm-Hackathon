jest.mock('../src/services/cloudinary.service', () => ({
  isCloudinaryReady: () => true,
  uploadImageBuffer: jest.fn(async () => ({
    url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
    publicId: 'waterwatch/reports/sample',
  })),
  deleteImage: jest.fn(async () => undefined),
}));

jest.mock('../src/services/weather.service', () => {
  const actual = jest.requireActual('../src/services/weather.service');
  return {
    ...actual,
    fetchWeatherForecast: jest.fn(async (latitude: number, longitude: number) => ({
      provider: 'open-meteo',
      fetchedAt: new Date(),
      forecastTime: new Date(),
      latitude,
      longitude,
      precipitation: 1.2,
      precipitationProbability: 70,
      rain: 1.2,
      temperature: 24,
      humidity: 80,
      weatherCode: 61,
      units: {
        precipitation: 'mm',
        precipitationProbability: '%',
        temperature: '°C',
        humidity: '%',
      },
      hourlyPreview: [],
      label: 'Weather forecast context — not a confirmed flood prediction',
      disclaimer:
        'Forecast values come from an external weather provider. They do not prove that a street will flood or that an incident is verified.',
    })),
  };
});

jest.mock('../src/services/gemini.service', () => {
  const actual = jest.requireActual('../src/services/gemini.service');
  return {
    ...actual,
    analyzeReportWithGemini: jest.fn(async (input: { category: string; description: string }) => ({
      suggestedCategory: input.category,
      summary: `AI summary: ${input.description.slice(0, 80)}`,
      suggestedPriority: 'MEDIUM',
      confidence: 0.81,
      reviewRequired: true,
      visibleEvidence: ['standing water visible'],
      extractedDetails: { landmarks: 'school entrance' },
      rawText: '{}',
    })),
  };
});
