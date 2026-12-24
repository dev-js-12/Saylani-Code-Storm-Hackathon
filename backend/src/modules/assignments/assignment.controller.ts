import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { ApiError } from '../../utils/ApiError';
import {
  addEvidenceImage,
  addProgressNote,
  getWorkerAssignment,
  listWorkerAssignments,
  submitCompletion,
  updateWorkerAssignmentStatus,
} from './assignment.service';

export const listAssignments = asyncHandler(async (req: Request, res: Response) => {
  const result = await listWorkerAssignments(req.user!.id, req.query as never);
  return sendSuccess(res, 200, 'Assigned work', result.items, result.meta);
});

export const getAssignment = asyncHandler(async (req: Request, res: Response) => {
  const result = await getWorkerAssignment(req.params.id, req.user!.id);
  return sendSuccess(res, 200, 'Assignment details', result);
});

export const patchAssignmentStatus = asyncHandler(async (req: Request, res: Response) => {
  const result = await updateWorkerAssignmentStatus(req.params.id, req.user!.id, req.body);
  return sendSuccess(res, 200, 'Assignment updated', result);
});

export const postNote = asyncHandler(async (req: Request, res: Response) => {
  const assignment = await addProgressNote(req.params.id, req.user!.id, req.body.note);
  return sendSuccess(res, 200, 'Progress note added', assignment);
});

export const postEvidence = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw new ApiError(400, 'An image file is required');
  const kind = ((req.query.kind as string) || 'after') as 'before' | 'after';
  const assignment = await addEvidenceImage(req.params.id, req.user!.id, kind, req.file);
  return sendSuccess(res, 200, 'Evidence image uploaded', assignment);
});

export const postCompletion = asyncHandler(async (req: Request, res: Response) => {
  const result = await submitCompletion(req.params.id, req.user!.id, req.body.completionReport);
  return sendSuccess(res, 200, 'Completion submitted for admin verification', result);
});
