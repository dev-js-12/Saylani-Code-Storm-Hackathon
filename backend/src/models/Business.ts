import { Document, Schema, Types, model } from 'mongoose';

export interface IBusiness extends Document {
  userId: Types.ObjectId;
  name: string;
  slug: string;
  logoUrl?: string;
  logoPublicId?: string;
  category: string;
  contactPerson: string;
  email: string;
  phone: string;
  website?: string;
  address: string;
  publicRecognition: boolean;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const businessSchema = new Schema<IBusiness>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    logoUrl: { type: String },
    logoPublicId: { type: String },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    contactPerson: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    website: { type: String, trim: true, maxlength: 200 },
    address: { type: String, required: true, trim: true, maxlength: 240 },
    publicRecognition: { type: Boolean, default: true },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const Business = model<IBusiness>('Business', businessSchema);
