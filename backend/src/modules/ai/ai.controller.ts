import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { answerChat } from './chat.service';

export const postChat = asyncHandler(async (req: Request, res: Response) => {
  const result = await answerChat(req.body.message, req.user?.role, req.body.history);
  return sendSuccess(res, 200, 'Chat reply', result);
});
