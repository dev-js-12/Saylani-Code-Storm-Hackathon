import { Document, Schema, Types, model } from 'mongoose';
import { NGOActivityStatus } from '../types/enums';

export interface INGOActivity extends Document {
  ngoId: Types.ObjectId;
  reportId: Types.ObjectId;
  title: string;
  description: string;
  progress: number;
  notes: string[];
  imageUrls: string[];
  imagePublicIds: string[];
  status: NGOActivityStatus;
  adminFeedback?: string;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const activitySchema = new Schema<INGOActivity>(
  {
    ngoId: { type: Schema.Types.ObjectId, ref: 'NGO', required: true, index: true },
    reportId: { type: Schema.Types.ObjectId, ref: 'Report', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    notes: { type: [String], default: [] },
    imageUrls: { type: [String], default: [] },
    imagePublicIds: { type: [String], default: [] },
    status: {
      type: String,
      enum: Object.values(NGOActivityStatus),
      default: NGOActivityStatus.IN_PROGRESS,
      index: true,
    },
    adminFeedback: { type: String, maxlength: 1000 },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

export const NGOActivity = model<INGOActivity>('NGOActivity', activitySchema);
