import { Document, Schema, Types, model } from 'mongoose';
import { ProjectStatus, ReportCategory } from '../types/enums';

export interface IProjectUpdate {
  note: string;
  imageUrl?: string;
  createdAt: Date;
}

export interface INGOProject extends Document {
  ngoId: Types.ObjectId;
  title: string;
  slug: string;
  description: string;
  problem: string;
  solution: string;
  category: ReportCategory;
  locationName: string;
  latitude: number;
  longitude: number;
  serviceArea: string;
  imageUrls: string[];
  budgetPkr: number;
  durationDays: number;
  expectedImpact: string;
  timeline: string;
  progress: number;
  status: ProjectStatus;
  updates: IProjectUpdate[];
  isDemo: boolean;
  publishedAt?: Date;
  reviewedBy?: Types.ObjectId;
  reviewNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const updateSchema = new Schema<IProjectUpdate>(
  {
    note: { type: String, required: true, trim: true, maxlength: 2000 },
    imageUrl: { type: String },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const projectSchema = new Schema<INGOProject>(
  {
    ngoId: { type: Schema.Types.ObjectId, ref: 'NGO', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    problem: { type: String, required: true, trim: true, maxlength: 2000 },
    solution: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: String, enum: Object.values(ReportCategory), required: true, index: true },
    locationName: { type: String, required: true, trim: true, maxlength: 120 },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    serviceArea: { type: String, required: true, trim: true, maxlength: 120 },
    imageUrls: { type: [String], default: [] },
    budgetPkr: { type: Number, required: true, min: 0 },
    durationDays: { type: Number, required: true, min: 1 },
    expectedImpact: { type: String, required: true, trim: true, maxlength: 2000 },
    timeline: { type: String, required: true, trim: true, maxlength: 240 },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    status: { type: String, enum: Object.values(ProjectStatus), default: ProjectStatus.DRAFT, index: true },
    updates: { type: [updateSchema], default: [] },
    isDemo: { type: Boolean, default: false, index: true },
    publishedAt: { type: Date },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewNotes: { type: String, maxlength: 1000 },
  },
  { timestamps: true }
);

projectSchema.index({ status: 1, createdAt: -1 });
projectSchema.index({ ngoId: 1, status: 1 });

export const NGOProject = model<INGOProject>('NGOProject', projectSchema);
