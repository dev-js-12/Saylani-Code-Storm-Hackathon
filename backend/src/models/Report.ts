import { Document, Schema, Types, model } from 'mongoose';
import { ReportCategory, ReportPriority, ReportStatus } from '../types/enums';

export interface GeoPoint {
  type: 'Point';
  coordinates: [number, number];
}

export interface CitizenUpdate {
  message: string;
  imageUrl?: string;
  imagePublicId?: string;
  createdAt: Date;
}

export interface IReport extends Document {
  referenceCode: string;
  reporterId: Types.ObjectId;
  title?: string;
  citizenCategory: ReportCategory;
  category: ReportCategory;
  description: string;
  isDemo: boolean;
  seedKey?: string;
  imageUrl?: string;
  imagePublicId?: string;
  location: GeoPoint;
  latitude: number;
  longitude: number;
  landmark?: string;
  status: ReportStatus;
  priority: ReportPriority;
  citizenPriorityHint?: ReportPriority;
  aiAnalysisId?: Types.ObjectId;
  weatherSnapshotId?: Types.ObjectId;
  assignedWorkerId?: Types.ObjectId;
  assignmentId?: Types.ObjectId;
  duplicateOf?: Types.ObjectId;
  adminNotes?: string;
  informationRequested: boolean;
  awaitingAdminVerification: boolean;
  citizenUpdates: CitizenUpdate[];
  createdAt: Date;
  updatedAt: Date;
}

const citizenUpdateSchema = new Schema<CitizenUpdate>(
  {
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    imageUrl: { type: String },
    imagePublicId: { type: String },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const reportSchema = new Schema<IReport>(
  {
    referenceCode: { type: String, required: true, unique: true, index: true },
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, trim: true, maxlength: 160 },
    isDemo: { type: Boolean, default: false, index: true },
    seedKey: { type: String, unique: true, sparse: true },
    citizenCategory: {
      type: String,
      enum: Object.values(ReportCategory),
      required: true,
    },
    category: {
      type: String,
      enum: Object.values(ReportCategory),
      required: true,
      index: true,
    },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
    imageUrl: { type: String },
    imagePublicId: { type: String },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (value: number[]) =>
            Array.isArray(value) &&
            value.length === 2 &&
            value[0] >= -180 &&
            value[0] <= 180 &&
            value[1] >= -90 &&
            value[1] <= 90,
          message: 'Invalid GeoJSON coordinates',
        },
      },
    },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    landmark: { type: String, trim: true, maxlength: 200 },
    status: {
      type: String,
      enum: Object.values(ReportStatus),
      default: ReportStatus.SUBMITTED,
      index: true,
    },
    priority: {
      type: String,
      enum: Object.values(ReportPriority),
      default: ReportPriority.MEDIUM,
      index: true,
    },
    citizenPriorityHint: { type: String, enum: Object.values(ReportPriority) },
    aiAnalysisId: { type: Schema.Types.ObjectId, ref: 'AIAnalysis' },
    weatherSnapshotId: { type: Schema.Types.ObjectId, ref: 'WeatherSnapshot' },
    assignedWorkerId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    assignmentId: { type: Schema.Types.ObjectId, ref: 'Assignment' },
    duplicateOf: { type: Schema.Types.ObjectId, ref: 'Report' },
    adminNotes: { type: String, maxlength: 2000 },
    informationRequested: { type: Boolean, default: false },
    awaitingAdminVerification: { type: Boolean, default: false },
    citizenUpdates: { type: [citizenUpdateSchema], default: [] },
  },
  { timestamps: true }
);

reportSchema.index({ location: '2dsphere' });
reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ category: 1, createdAt: -1 });
reportSchema.index({ reporterId: 1, createdAt: -1 });
reportSchema.index({ assignedWorkerId: 1, status: 1 });
reportSchema.index({ priority: 1, createdAt: -1 });

reportSchema.set('toJSON', {
  transform: (_doc, ret) => {
    const obj = ret as unknown as Record<string, unknown>;
    delete obj.__v;
    return obj;
  },
});

export const Report = model<IReport>('Report', reportSchema);
