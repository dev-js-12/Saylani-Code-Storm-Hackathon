import { Document, Schema, Types, model } from 'mongoose';
import { InvitationStatus } from '../types/enums';

export interface INGOInvitation extends Document {
  organizationName: string;
  contactEmail: string;
  tokenHash: string;
  status: InvitationStatus;
  expiresAt: Date;
  invitedBy: Types.ObjectId;
  acceptedAt?: Date;
  acceptedNgoId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const invitationSchema = new Schema<INGOInvitation>(
  {
    organizationName: { type: String, required: true, trim: true, maxlength: 120 },
    contactEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: Object.values(InvitationStatus),
      default: InvitationStatus.PENDING,
      index: true,
    },
    expiresAt: { type: Date, required: true, index: true },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    acceptedAt: { type: Date },
    acceptedNgoId: { type: Schema.Types.ObjectId, ref: 'NGO' },
  },
  { timestamps: true }
);

export const NGOInvitation = model<INGOInvitation>('NGOInvitation', invitationSchema);
