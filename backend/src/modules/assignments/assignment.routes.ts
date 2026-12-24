import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { authorize } from '../../middleware/rbac';
import { upload } from '../../middleware/upload';
import { validate } from '../../middleware/validate';
import { UserRole } from '../../types/enums';
import {
  getAssignment,
  listAssignments,
  patchAssignmentStatus,
  postCompletion,
  postEvidence,
  postNote,
} from './assignment.controller';
import {
  assignmentIdParamSchema,
  completionSchema,
  evidenceQuerySchema,
  listAssignmentsQuerySchema,
  progressNoteSchema,
  updateAssignmentStatusSchema,
} from './assignment.schema';

const router = Router();

router.use(authenticate, authorize(UserRole.FIELD_WORKER));
router.get('/', validate({ query: listAssignmentsQuerySchema }), listAssignments);
router.get('/:id', validate({ params: assignmentIdParamSchema }), getAssignment);
router.patch(
  '/:id/status',
  validate({ params: assignmentIdParamSchema, body: updateAssignmentStatusSchema }),
  patchAssignmentStatus
);
router.post(
  '/:id/notes',
  validate({ params: assignmentIdParamSchema, body: progressNoteSchema }),
  postNote
);
router.post(
  '/:id/evidence',
  upload.single('image'),
  validate({ params: assignmentIdParamSchema, query: evidenceQuerySchema }),
  postEvidence
);
router.post(
  '/:id/complete',
  validate({ params: assignmentIdParamSchema, body: completionSchema }),
  postCompletion
);

export default router;
