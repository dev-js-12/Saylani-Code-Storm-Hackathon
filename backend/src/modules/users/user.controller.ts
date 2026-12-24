import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { createStaffAccount, listFieldWorkers, listUsers } from './user.service';

export const createStaff = asyncHandler(async (req: Request, res: Response) => {
  const user = await createStaffAccount(req.body);
  return sendSuccess(res, 201, 'Staff account created', user);
});

export const getUsers = asyncHandler(async (req: Request, res: Response) => {
  const result = await listUsers(req.query as unknown as { role?: never; page: number; limit: number });
  return sendSuccess(res, 200, 'Users retrieved', result.items, result.meta);
});

export const getFieldWorkers = asyncHandler(async (_req: Request, res: Response) => {
  const workers = await listFieldWorkers();
  return sendSuccess(res, 200, 'Field workers retrieved', workers);
});
