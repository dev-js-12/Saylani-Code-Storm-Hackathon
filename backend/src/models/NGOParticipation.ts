import { Document, Schema, Types, model } from 'mongoose';
import { NGOParticipationStatus } from '../types/enums';

export interface INGOParticipation extends Document {
  reportId: Types.ObjectId;
  ngoId: Types.ObjectId;
  status: NGOParticipationStatus;
  adminInstructions?: string;
  responseNote?: string;
  sharedBy: Types.ObjectId;
  viewedAt?: Date;
  respondedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const participationSchema = new Schema<INGOParticipation>(
  {
    reportId: { type: Schema.Types.ObjectId, ref: 'Report', required: true, index: true },
    ngoId: { type: Schema.Types.ObjectId, ref: 'NGO', required: true, index: true },
    status: {
      type: String,
      enum: Object.values(NGOParticipationStatus),
      default: NGOParticipationStatus.SHARED,
      index: true,
    },
    adminInstructions: { type: String, maxlength: 2000 },
    responseNote: { type: String, maxlength: 2000 },
    sharedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    viewedAt: { type: Date },
    respondedAt: { type: Date },
  },
  { timestamps: true }
);

participationSchema.index({ reportId: 1, ngoId: 1 }, { unique: true });

export const NGOParticipation = model<INGOParticipation>('NGOParticipation', participationSchema);
