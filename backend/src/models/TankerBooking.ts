import { Document, Schema, Types, model } from 'mongoose';
import { TankerBookingStatus } from '../types/enums';

export interface ITankerBooking extends Document {
  citizenId: Types.ObjectId;
  providerId: Types.ObjectId;
  vehicleId?: Types.ObjectId;
  location: string;
  latitude: number;
  longitude: number;
  capacityGallons: number;
  notes?: string;
  status: TankerBookingStatus;
  evidenceUrls: string[];
  rating?: number;
  complaint?: string;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<ITankerBooking>(
  {
    citizenId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    providerId: { type: Schema.Types.ObjectId, ref: 'TankerProvider', required: true, index: true },
    vehicleId: { type: Schema.Types.ObjectId, ref: 'TankerVehicle' },
    location: { type: String, required: true, trim: true, maxlength: 240 },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    capacityGallons: { type: Number, required: true, min: 100 },
    notes: { type: String, maxlength: 1000 },
    status: {
      type: String,
      enum: Object.values(TankerBookingStatus),
      default: TankerBookingStatus.REQUESTED,
      index: true,
    },
    evidenceUrls: { type: [String], default: [] },
    rating: { type: Number, min: 1, max: 5 },
    complaint: { type: String, maxlength: 1000 },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const TankerBooking = model<ITankerBooking>('TankerBooking', bookingSchema);
