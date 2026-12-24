import { Document, Schema, Types, model } from 'mongoose';
import { TankerProviderStatus } from '../types/enums';

export interface ITankerProvider extends Document {
  userId: Types.ObjectId;
  name: string;
  slug: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  waterSource: string;
  serviceAreas: string[];
  ratePerDelivery: number;
  latitude?: number;
  longitude?: number;
  documentUrls: string[];
  verificationStatus: TankerProviderStatus;
  verificationNotes?: string;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const providerSchema = new Schema<ITankerProvider>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    contactPerson: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    address: { type: String, required: true, trim: true, maxlength: 240 },
    waterSource: { type: String, required: true, trim: true, maxlength: 240 },
    serviceAreas: { type: [String], default: [] },
    ratePerDelivery: { type: Number, required: true, min: 0 },
    latitude: { type: Number },
    longitude: { type: Number },
    documentUrls: { type: [String], default: [] },
    verificationStatus: {
      type: String,
      enum: Object.values(TankerProviderStatus),
      default: TankerProviderStatus.PENDING,
      index: true,
    },
    verificationNotes: { type: String, maxlength: 1000 },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const TankerProvider = model<ITankerProvider>('TankerProvider', providerSchema);
