export type UserRole = 'CITIZEN' | 'ADMIN' | 'FIELD_WORKER' | 'NGO' | 'BUSINESS' | 'TANKER_PROVIDER';
export type ReportCategory =
  | 'WATER_LEAKAGE'
  | 'WATER_SHORTAGE'
  | 'BLOCKED_DRAIN'
  | 'WATERLOGGING'
  | 'OTHER';
export type ReportStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'REJECTED'
  | 'DUPLICATE';
export type ReportPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type AssignmentStatus = 'ASSIGNED' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiFailure {
  success: false;
  message: string;
  errors?: Array<{ path: string; message: string }> | string[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  avatarUrl?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface AuthPayload {
  user: User;
  token: string;
}

export interface Report {
  _id?: string;
  id?: string;
  referenceCode: string;
  reporterId?: string | { _id?: string; id?: string; name?: string; email?: string; role?: UserRole };
  citizenCategory?: ReportCategory;
  category: ReportCategory;
  description: string;
  imageUrl?: string;
  latitude: number;
  longitude: number;
  landmark?: string;
  status: ReportStatus;
  priority: ReportPriority;
  assignedWorkerId?: string | { _id?: string; id?: string; name?: string; email?: string };
  assignmentId?: string;
  duplicateOf?: string;
  adminNotes?: string;
  informationRequested?: boolean;
  awaitingAdminVerification?: boolean;
  citizenUpdates?: Array<{ message: string; imageUrl?: string; createdAt: string }>;
  createdAt: string;
  updatedAt?: string;
}

export interface PublicReport {
  id: string;
  title?: string;
  referenceCode: string;
  category: ReportCategory;
  status: ReportStatus;
  priority: ReportPriority;
  latitude: number;
  longitude: number;
  landmark?: string;
  description?: string;
  imageUrl?: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface PublicStats {
  totalPublicReports: number;
  openReports: number;
  resolvedReports: number;
  byCategory: Record<string, number>;
  disclaimer: string;
}

export interface DuplicateCandidate {
  reportId: string;
  referenceCode: string;
  distanceMeters: number;
  score: number;
  reason: string;
}

export interface AIAnalysis {
  _id?: string;
  suggestedCategory?: ReportCategory;
  summary?: string;
  suggestedPriority?: ReportPriority;
  confidence?: number;
  reviewRequired?: boolean;
  status?: string;
  fallbackUsed?: boolean;
  errorMessage?: string;
  visibleEvidence?: string[];
  duplicateCandidates?: DuplicateCandidate[];
  reviewedAt?: string;
  reviewDecision?: string;
  aiModel?: string;
}

export interface WeatherSnapshot {
  provider: string;
  fetchedAt: string;
  forecastTime?: string;
  latitude: number;
  longitude: number;
  precipitation?: number;
  precipitationProbability?: number;
  rain?: number;
  temperature?: number;
  humidity?: number;
  hourlyPreview?: Array<{ time: string; precipitation?: number; precipitationProbability?: number }>;
  units?: {
    precipitation: string;
    precipitationProbability: string;
    temperature: string;
    humidity: string;
  };
  label: string;
  disclaimer: string;
  errorMessage?: string;
}

export interface StatusHistoryEntry {
  id?: string;
  fromStatus: ReportStatus | null;
  toStatus: ReportStatus;
  reason: string;
  createdAt: string;
  actorRole?: string | null;
  actorName?: string;
}

export interface Assignment {
  _id?: string;
  id?: string;
  reportId: string | Report;
  assignedTo: string;
  assignedBy: string;
  assignedAt: string;
  notes?: string;
  status: AssignmentStatus;
  acceptedAt?: string;
  progressNotes?: Array<{ note: string; createdAt: string }>;
  beforeImages?: Array<{ url: string; uploadedAt: string }>;
  afterImages?: Array<{ url: string; uploadedAt: string }>;
  completionReport?: string;
  completedAt?: string;
}

export interface ReportDetail {
  report: Report;
  analysis: AIAnalysis | null;
  weather: WeatherSnapshot | null;
  assignment: Assignment | { status: AssignmentStatus; completedAt?: string; afterImages?: Array<{ url: string }> } | null;
  statusHistory: StatusHistoryEntry[];
}

export interface AnalyticsSummary {
  totals: {
    totalReports: number;
    openReports: number;
    resolvedReports: number;
    rejectedReports: number;
    duplicateReports: number;
    awaitingVerification: number;
    fieldWorkers: number;
    citizens: number;
    activeNgos?: number;
    highPriority?: number;
  };
  byStatus: Record<string, number>;
  byCategory: Record<string, number>;
  byPriority: Record<string, number>;
  last7Days: Array<{ _id: string; count: number }>;
  waterloggingClusters: Array<{ latitude: number; longitude: number; count: number; note: string }>;
  recentReports: Report[];
  disclaimer: string;
}

export interface MapReport {
  _id?: string;
  id?: string;
  referenceCode: string;
  category: ReportCategory;
  status: ReportStatus;
  priority: ReportPriority;
  latitude: number;
  longitude: number;
  createdAt: string;
  assignedWorkerId?: string;
  landmark?: string;
}
