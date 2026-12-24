import { Document, Schema, Types, model } from 'mongoose';
import { NGOVerificationStatus, ReportCategory } from '../types/enums';

export interface INGO extends Document {
  userId: Types.ObjectId;
  name: string;
  slug: string;
  logoUrl?: string;
  logoPublicId?: string;
  coverUrl?: string;
  description?: string;
  mission?: string;
  contactEmail: string;
  phone?: string;
  website?: string;
  address?: string;
  serviceAreas: string[];
  supportedCategories: ReportCategory[];
  socialLinks?: Record<string, string>;
  publicLatitude?: number;
  publicLongitude?: number;
  showPublicLocation: boolean;
  isDemo: boolean;
  directoryListing: boolean;
  initials?: string;
  verificationStatus: NGOVerificationStatus;
  verificationNotes?: string;
  verifiedAt?: Date;
  verifiedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ngoSchema = new Schema<INGO>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    logoUrl: { type: String },
    logoPublicId: { type: String },
    coverUrl: { type: String },
    description: { type: String, maxlength: 2000 },
    mission: { type: String, maxlength: 2000 },
    contactEmail: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, maxlength: 20 },
    website: { type: String, maxlength: 200 },
    address: { type: String, maxlength: 240 },
    serviceAreas: { type: [String], default: [] },
    supportedCategories: {
      type: [String],
      enum: Object.values(ReportCategory),
      default: [],
    },
    socialLinks: { type: Schema.Types.Mixed },
    publicLatitude: { type: Number, min: -90, max: 90 },
    publicLongitude: { type: Number, min: -180, max: 180 },
    showPublicLocation: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false, index: true },
    directoryListing: { type: Boolean, default: false, index: true },
    initials: { type: String, trim: true, maxlength: 6 },
    verificationStatus: {
      type: String,
      enum: Object.values(NGOVerificationStatus),
      default: NGOVerificationStatus.PENDING,
      index: true,
    },
    verificationNotes: { type: String, maxlength: 1000 },
    verifiedAt: { type: Date },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const NGO = model<INGO>('NGO', ngoSchema);
