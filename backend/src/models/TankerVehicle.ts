import { Document, Schema, Types, model } from 'mongoose';
import { TankerVehicleStatus } from '../types/enums';

export interface ITankerVehicle extends Document {
  providerId: Types.ObjectId;
  registrationNumber: string;
  capacityGallons: number;
  driverName: string;
  driverPhone?: string;
  imageUrl?: string;
  availability: TankerVehicleStatus;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const vehicleSchema = new Schema<ITankerVehicle>(
  {
    providerId: { type: Schema.Types.ObjectId, ref: 'TankerProvider', required: true, index: true },
    registrationNumber: { type: String, required: true, trim: true, uppercase: true, maxlength: 20 },
    capacityGallons: { type: Number, required: true, min: 100 },
    driverName: { type: String, required: true, trim: true, maxlength: 80 },
    driverPhone: { type: String, trim: true, maxlength: 20 },
    imageUrl: { type: String },
    availability: {
      type: String,
      enum: Object.values(TankerVehicleStatus),
      default: TankerVehicleStatus.AVAILABLE,
      index: true,
    },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

vehicleSchema.index({ providerId: 1, registrationNumber: 1 }, { unique: true });

export const TankerVehicle = model<ITankerVehicle>('TankerVehicle', vehicleSchema);
