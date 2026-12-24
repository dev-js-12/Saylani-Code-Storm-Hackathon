import { Document, Schema, Types, model } from 'mongoose';
import { DonationReviewStatus } from '../types/enums';

export interface ISponsorshipEvidence extends Document {
  sponsorshipId: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  amount: number;
  notes?: string;
  imageUrl?: string;
  imagePublicId?: string;
  reviewStatus: DonationReviewStatus;
  reviewNotes?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const evidenceSchema = new Schema<ISponsorshipEvidence>(
  {
    sponsorshipId: { type: Schema.Types.ObjectId, ref: 'Sponsorship', required: true, index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 1 },
    notes: { type: String, maxlength: 2000 },
    imageUrl: { type: String },
    imagePublicId: { type: String },
    reviewStatus: {
      type: String,
      enum: Object.values(DonationReviewStatus),
      default: DonationReviewStatus.PENDING_REVIEW,
      index: true,
    },
    reviewNotes: { type: String, maxlength: 1000 },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const SponsorshipEvidence = model<ISponsorshipEvidence>('SponsorshipEvidence', evidenceSchema);
