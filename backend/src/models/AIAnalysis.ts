import { Document, Schema, Types, model } from 'mongoose';
import { AnalysisStatus, ReportCategory, ReportPriority } from '../types/enums';

export interface DuplicateCandidate {
  reportId: Types.ObjectId;
  referenceCode: string;
  distanceMeters: number;
  score: number;
  reason: string;
}

export interface IAIAnalysis extends Document {
  reportId: Types.ObjectId;
  status: AnalysisStatus;
  suggestedCategory?: ReportCategory;
  summary?: string;
  suggestedPriority?: ReportPriority;
  confidence?: number;
  reviewRequired: boolean;
  aiModel: string;
  provider: string;
  visibleEvidence: string[];
  extractedDetails?: {
    duration?: string;
    landmarks?: string;
    impact?: string;
  };
  duplicateCandidates: DuplicateCandidate[];
  fallbackUsed: boolean;
  errorMessage?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  reviewDecision?: 'ACCEPTED' | 'CORRECTED';
  createdAt: Date;
  updatedAt: Date;
}

const duplicateCandidateSchema = new Schema<DuplicateCandidate>(
  {
    reportId: { type: Schema.Types.ObjectId, ref: 'Report', required: true },
    referenceCode: { type: String, required: true },
    distanceMeters: { type: Number, required: true },
    score: { type: Number, required: true },
    reason: { type: String, required: true },
  },
  { _id: false }
);

const aiAnalysisSchema = new Schema<IAIAnalysis>(
  {
    reportId: { type: Schema.Types.ObjectId, ref: 'Report', required: true, unique: true, index: true },
    status: { type: String, enum: Object.values(AnalysisStatus), required: true },
    suggestedCategory: { type: String, enum: Object.values(ReportCategory) },
    summary: { type: String, maxlength: 2000 },
    suggestedPriority: { type: String, enum: Object.values(ReportPriority) },
    confidence: { type: Number, min: 0, max: 1 },
    reviewRequired: { type: Boolean, default: true },
    aiModel: { type: String, required: true },
    provider: { type: String, required: true, default: 'gemini' },
    visibleEvidence: { type: [String], default: [] },
    extractedDetails: {
      duration: String,
      landmarks: String,
      impact: String,
    },
    duplicateCandidates: { type: [duplicateCandidateSchema], default: [] },
    fallbackUsed: { type: Boolean, default: false },
    errorMessage: { type: String },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    reviewDecision: { type: String, enum: ['ACCEPTED', 'CORRECTED'] },
  },
  { timestamps: true }
);

export const AIAnalysis = model<IAIAnalysis>('AIAnalysis', aiAnalysisSchema);
