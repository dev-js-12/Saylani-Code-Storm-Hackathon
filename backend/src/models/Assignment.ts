import { Document, Schema, Types, model } from 'mongoose';
import { AssignmentStatus } from '../types/enums';

export interface EvidenceImage {
  url: string;
  publicId?: string;
  uploadedAt: Date;
}

export interface ProgressNote {
  note: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

export interface IAssignment extends Document {
  reportId: Types.ObjectId;
  assignedTo: Types.ObjectId;
  assignedBy: Types.ObjectId;
  assignedAt: Date;
  notes?: string;
  status: AssignmentStatus;
  acceptedAt?: Date;
  progressNotes: ProgressNote[];
  beforeImages: EvidenceImage[];
  afterImages: EvidenceImage[];
  completionReport?: string;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const evidenceImageSchema = new Schema<EvidenceImage>(
  {
    url: { type: String, required: true },
    publicId: { type: String },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const progressNoteSchema = new Schema<ProgressNote>(
  {
    note: { type: String, required: true, trim: true, maxlength: 2000 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const assignmentSchema = new Schema<IAssignment>(
  {
    reportId: { type: Schema.Types.ObjectId, ref: 'Report', required: true, index: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedAt: { type: Date, default: Date.now },
    notes: { type: String, maxlength: 2000 },
    status: {
      type: String,
      enum: Object.values(AssignmentStatus),
      default: AssignmentStatus.ASSIGNED,
      index: true,
    },
    acceptedAt: { type: Date },
    progressNotes: { type: [progressNoteSchema], default: [] },
    beforeImages: { type: [evidenceImageSchema], default: [] },
    afterImages: { type: [evidenceImageSchema], default: [] },
    completionReport: { type: String, maxlength: 4000 },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

assignmentSchema.index({ assignedTo: 1, status: 1, assignedAt: -1 });
assignmentSchema.index({ reportId: 1, status: 1 });

export const Assignment = model<IAssignment>('Assignment', assignmentSchema);
