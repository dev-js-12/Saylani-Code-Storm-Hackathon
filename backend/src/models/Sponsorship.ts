import { Document, Schema, Types, model } from 'mongoose';
import { SponsorshipStatus } from '../types/enums';

export interface ISponsorship extends Document {
  projectId: Types.ObjectId;
  ngoId: Types.ObjectId;
  businessId: Types.ObjectId;
  amountProposed: number;
  amountCommitted: number;
  amountReceived: number;
  message: string;
  ngoResponse?: string;
  status: SponsorshipStatus;
  recognitionApproved: boolean;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const sponsorshipSchema = new Schema<ISponsorship>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'NGOProject', required: true, index: true },
    ngoId: { type: Schema.Types.ObjectId, ref: 'NGO', required: true, index: true },
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    amountProposed: { type: Number, required: true, min: 1 },
    amountCommitted: { type: Number, default: 0, min: 0 },
    amountReceived: { type: Number, default: 0, min: 0 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    ngoResponse: { type: String, trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: Object.values(SponsorshipStatus),
      default: SponsorshipStatus.PROPOSED,
      index: true,
    },
    recognitionApproved: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const Sponsorship = model<ISponsorship>('Sponsorship', sponsorshipSchema);
