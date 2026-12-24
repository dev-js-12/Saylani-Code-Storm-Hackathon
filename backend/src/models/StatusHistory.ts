import { Document, Schema, Types, model } from 'mongoose';
import { ReportStatus } from '../types/enums';

export interface IStatusHistory extends Document {
  reportId: Types.ObjectId;
  fromStatus: ReportStatus | null;
  toStatus: ReportStatus;
  changedBy: Types.ObjectId;
  reason: string;
  createdAt: Date;
}

const statusHistorySchema = new Schema<IStatusHistory>(
  {
    reportId: { type: Schema.Types.ObjectId, ref: 'Report', required: true, index: true },
    fromStatus: {
      type: String,
      enum: [...Object.values(ReportStatus), null],
      default: null,
    },
    toStatus: { type: String, enum: Object.values(ReportStatus), required: true },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

statusHistorySchema.index({ reportId: 1, createdAt: 1 });

export const StatusHistory = model<IStatusHistory>('StatusHistory', statusHistorySchema);
