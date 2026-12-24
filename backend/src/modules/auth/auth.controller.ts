import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { getCurrentUser, loginUser, registerBusiness, registerCitizen, registerTankerProvider } from './auth.service';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await registerCitizen(req.body);
  return sendSuccess(res, 201, 'Account created', result);
});

export const registerBusinessAccount = asyncHandler(async (req: Request, res: Response) => {
  const result = await registerBusiness(req.body, req.file);
  return sendSuccess(res, 201, 'Business account created', result);
});

export const registerTankerAccount = asyncHandler(async (req: Request, res: Response) => {
  const files = req.files as { vehicle?: Express.Multer.File[]; document?: Express.Multer.File[] } | undefined;
  const result = await registerTankerProvider(req.body, {
    vehicle: files?.vehicle?.[0],
    document: files?.document?.[0],
  });
  return sendSuccess(res, 201, 'Tanker provider application submitted', result);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginUser(req.body);
  return sendSuccess(res, 200, 'Login successful', result);
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await getCurrentUser(req.user!.id);
  return sendSuccess(res, 200, 'Current user', user);
});
