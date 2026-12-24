import { Document, Schema, Types, model } from 'mongoose';
import { DonationReviewStatus } from '../types/enums';

export interface INGODonationDetails extends Document {
  ngoId: Types.ObjectId;
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban?: string;
  instructions?: string;
  paymentLinks: string[];
  reviewStatus: DonationReviewStatus;
  reviewNotes?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const donationSchema = new Schema<INGODonationDetails>(
  {
    ngoId: { type: Schema.Types.ObjectId, ref: 'NGO', required: true, unique: true, index: true },
    bankName: { type: String, required: true, trim: true, maxlength: 120 },
    accountTitle: { type: String, required: true, trim: true, maxlength: 120 },
    accountNumber: { type: String, required: true, trim: true, maxlength: 40 },
    iban: { type: String, trim: true, maxlength: 40 },
    instructions: { type: String, maxlength: 1000 },
    paymentLinks: { type: [String], default: [] },
    reviewStatus: {
      type: String,
      enum: Object.values(DonationReviewStatus),
      default: DonationReviewStatus.PENDING_REVIEW,
      index: true,
    },
    reviewNotes: { type: String, maxlength: 1000 },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

export const NGODonationDetails = model<INGODonationDetails>('NGODonationDetails', donationSchema);
