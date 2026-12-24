import { Document, Schema, Types, model } from 'mongoose';

export interface IWeatherSnapshot extends Document {
  reportId: Types.ObjectId;
  provider: string;
  fetchedAt: Date;
  forecastTime?: Date;
  latitude: number;
  longitude: number;
  precipitation?: number;
  precipitationProbability?: number;
  rain?: number;
  temperature?: number;
  humidity?: number;
  weatherCode?: number;
  units: {
    precipitation: string;
    precipitationProbability: string;
    temperature: string;
    humidity: string;
  };
  hourlyPreview: Array<{
    time: string;
    precipitation?: number;
    precipitationProbability?: number;
  }>;
  label: string;
  disclaimer: string;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const weatherSnapshotSchema = new Schema<IWeatherSnapshot>(
  {
    reportId: { type: Schema.Types.ObjectId, ref: 'Report', required: true, unique: true, index: true },
    provider: { type: String, required: true, default: 'open-meteo' },
    fetchedAt: { type: Date, required: true, default: Date.now },
    forecastTime: { type: Date },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    precipitation: { type: Number },
    precipitationProbability: { type: Number },
    rain: { type: Number },
    temperature: { type: Number },
    humidity: { type: Number },
    weatherCode: { type: Number },
    units: {
      precipitation: { type: String, default: 'mm' },
      precipitationProbability: { type: String, default: '%' },
      temperature: { type: String, default: '°C' },
      humidity: { type: String, default: '%' },
    },
    hourlyPreview: [
      {
        time: String,
        precipitation: Number,
        precipitationProbability: Number,
      },
    ],
    label: {
      type: String,
      default: 'Weather forecast context — not a confirmed flood prediction',
    },
    disclaimer: {
      type: String,
      default:
        'Forecast values come from an external weather provider. They do not prove that a street will flood or that an incident is verified.',
    },
    errorMessage: { type: String },
  },
  { timestamps: true }
);

export const WeatherSnapshot = model<IWeatherSnapshot>('WeatherSnapshot', weatherSnapshotSchema);
