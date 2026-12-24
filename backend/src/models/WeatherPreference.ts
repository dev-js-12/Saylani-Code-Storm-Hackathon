import { Document, Schema, Types, model } from 'mongoose';

export interface IWeatherPreference extends Document {
  userId: Types.ObjectId;
  alertsEnabled: boolean;
  locationEnabled: boolean;
  latitude?: number;
  longitude?: number;
  areaLabel?: string;
  lastAlertAt?: Date;
  lastAlertKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const preferenceSchema = new Schema<IWeatherPreference>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    alertsEnabled: { type: Boolean, default: false },
    locationEnabled: { type: Boolean, default: false },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    areaLabel: { type: String, maxlength: 120 },
    lastAlertAt: { type: Date },
    lastAlertKey: { type: String },
  },
  { timestamps: true }
);

export const WeatherPreference = model<IWeatherPreference>('WeatherPreference', preferenceSchema);
