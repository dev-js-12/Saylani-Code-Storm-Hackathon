import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { fetchWeatherForecast } from '../../services/weather.service';

export const getForecast = asyncHandler(async (req: Request, res: Response) => {
  const { latitude, longitude } = req.query as unknown as { latitude: number; longitude: number };
  const forecast = await fetchWeatherForecast(latitude, longitude);
  return sendSuccess(res, 200, 'Weather forecast context', forecast);
});
