'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import IssueMap from '@/components/maps/map-loader';
import { AnalysisCard } from '@/components/reports/analysis-card';
import { WeatherCard } from '@/components/weather/weather-card';
import { PageHeader } from '@/components/shared/page-header';
import { ALLOWED_IMAGE_TYPES, CATEGORIES, CATEGORY_LABELS, DEFAULT_MAP_CENTER, KARACHI_AREAS, MAX_IMAGE_BYTES } from '@/lib/constants';
import { requestCurrentPosition } from '@/lib/geolocation';
import { getErrorMessage } from '@/services/api';
import { reportsService } from '@/services/reports.service';
import type { ReportCategory, ReportDetail } from '@/types/api';

const schema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120, 'Title must be 120 characters or fewer'),
  category: z.enum(['WATER_LEAKAGE', 'WATER_SHORTAGE', 'BLOCKED_DRAIN', 'WATERLOGGING', 'OTHER']),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000, 'Description must be 2000 characters or fewer'),
  landmark: z.string().trim().max(200, 'Area or landmark must be 200 characters or fewer').optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

type FormValues = z.infer<typeof schema>;

const STEPS = ['Issue information', 'Location', 'Evidence', 'Review & submit'];

export default function NewReportPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<ReportDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      category: 'WATER_LEAKAGE',
      description: '',
      landmark: '',
      latitude: undefined as unknown as number,
      longitude: undefined as unknown as number,
    },
  });

  const values = form.watch();
  const selected = useMemo(
    () =>
      Number.isFinite(values.latitude) && Number.isFinite(values.longitude)
        ? { latitude: values.latitude, longitude: values.longitude }
        : null,
    [values.latitude, values.longitude]
  );

  const setCoords = (latitude: number, longitude: number) => {
    form.setValue('latitude', latitude, { shouldValidate: true });
    form.setValue('longitude', longitude, { shouldValidate: true });
    setLocationError(null);
  };

  const locate = async () => {
    setLocating(true);
    try {
      const position = await requestCurrentPosition();
      setCoords(position.latitude, position.longitude);
      toast.success('Current location selected');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Select a location on the map.');
    } finally {
      setLocating(false);
    }
  };

  const onFile = (next?: File) => {
    setFileError(null);
    if (!next) return;
    if (!ALLOWED_IMAGE_TYPES.includes(next.type)) {
      setFileError('Only JPEG, PNG, and WebP images are allowed.');
      return;
    }
    if (next.size > MAX_IMAGE_BYTES) {
      setFileError('Image must be 5 MB or smaller.');
      return;
    }
    setFile(next);
    setPreview(URL.createObjectURL(next));
  };

  const nextStep = async () => {
    if (step === 0) {
      const valid = await form.trigger(['title', 'category', 'description']);
      if (!valid) return;
    }
    if (step === 1) {
      if (!selected) {
        setLocationError('Select a location using GPS, an area shortcut, or the map.');
        return;
      }
      const valid = await form.trigger(['latitude', 'longitude', 'landmark']);
      if (!valid) return;
    }
    if (step === 2 && fileError) return;
    setStep((value) => Math.min(value + 1, STEPS.length - 1));
  };

  const submit = form.handleSubmit(async (formValues) => {
    setError(null);
    const payload = new FormData();
    payload.append('category', formValues.category);
    payload.append('description', `${formValues.title.trim()}\n\n${formValues.description.trim()}`.slice(0, 2000));
    payload.append('latitude', String(formValues.latitude));
    payload.append('longitude', String(formValues.longitude));
    payload.append('landmark', formValues.landmark?.trim() || formValues.title.trim());
    if (file) payload.append('image', file);

    try {
      const detail = await reportsService.create(payload, setProgress);
      setResult(detail);
      toast.success('Report submitted');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  });

  if (result) {
    return (
      <div className="space-y-4">
        <PageHeader title="Report submitted" description={`Reference ${result.report.referenceCode}. AI output below is a suggestion for administrator review.`} />
        <AnalysisCard analysis={result.analysis} />
        <WeatherCard weather={result.weather} />
        <Button onClick={() => router.push(`/citizen/reports/${result.report._id || result.report.id}`)}>View report</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Guided reporting"
        title="Report a water issue"
        description="Complete each step, review the details, and submit. Location is required. A photo is optional."
      />
      <div className="grid gap-2 sm:grid-cols-4">
        {STEPS.map((label, index) => (
          <div key={label} className={`rounded-2xl px-3 py-3 text-sm ${index === step ? 'bg-navy text-white' : 'bg-white text-navy ring-1 ring-border'}`}>
            <p className="text-xs opacity-70">Step {index + 1}</p>
            <p className="font-medium">{label}</p>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{STEPS[step]}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {step === 0 ? (
            <>
              <Field label="Report title" required error={form.formState.errors.title?.message}>
                <Input id="title" {...form.register('title')} />
              </Field>
              <Field label="Issue category" required error={form.formState.errors.category?.message}>
                <Select id="category" {...form.register('category')}>
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>{CATEGORY_LABELS[item]}</option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Detailed description"
                required
                hint="Minimum 10 characters. Describe what you observed."
                error={form.formState.errors.description?.message}
              >
                <Textarea id="description" {...form.register('description')} />
              </Field>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" onClick={() => void locate()} disabled={locating}>
                  {locating ? 'Reading location…' : 'Use my GPS location'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setCoords(DEFAULT_MAP_CENTER[0], DEFAULT_MAP_CENTER[1])}>
                  Start from Karachi center
                </Button>
              </div>
              <Field label="Area or landmark" hint="Optional public-facing area name, up to 200 characters." error={form.formState.errors.landmark?.message}>
                <Input id="landmark" {...form.register('landmark')} />
              </Field>
              <div className="flex flex-wrap gap-2">
                {KARACHI_AREAS.map((area) => (
                  <button
                    key={area.name}
                    type="button"
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs text-navy hover:bg-slate-200"
                    onClick={() => {
                      form.setValue('landmark', area.name);
                      setCoords(area.latitude, area.longitude);
                    }}
                  >
                    {area.name}
                  </button>
                ))}
              </div>
              <IssueMap selected={selected} onPick={setCoords} height={340} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Latitude" required error={form.formState.errors.latitude?.message}>
                  <Input
                    id="lat"
                    type="number"
                    step="any"
                    value={Number.isFinite(values.latitude) ? values.latitude : ''}
                    onChange={(event) => form.setValue('latitude', Number(event.target.value), { shouldValidate: true })}
                  />
                </Field>
                <Field label="Longitude" required error={form.formState.errors.longitude?.message}>
                  <Input
                    id="lng"
                    type="number"
                    step="any"
                    value={Number.isFinite(values.longitude) ? values.longitude : ''}
                    onChange={(event) => form.setValue('longitude', Number(event.target.value), { shouldValidate: true })}
                  />
                </Field>
              </div>
              {locationError ? <p className="text-sm text-red-700">{locationError}</p> : null}
            </>
          ) : null}

          {step === 2 ? (
            <>
              <Field label="Issue image" hint="Optional. JPEG, PNG, or WebP up to 5 MB." error={fileError || undefined}>
                <Input id="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onFile(event.target.files?.[0])} />
              </Field>
              {preview ? (
                <div className="space-y-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="Selected issue" className="max-h-56 rounded-xl object-cover" />
                  <Button type="button" variant="outline" size="sm" onClick={() => { setFile(null); setPreview(null); setFileError(null); }}>
                    Remove image
                  </Button>
                </div>
              ) : fileError ? (
                <div className="space-y-2">
                  <p className="text-sm text-muted">Choose a valid image, or clear this selection to continue without a photo.</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFile(null);
                      setPreview(null);
                      setFileError(null);
                      const input = document.getElementById('image') as HTMLInputElement | null;
                      if (input) input.value = '';
                    }}
                  >
                    Clear invalid file
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted">No image selected. You can continue without a photo.</p>
              )}
            </>
          ) : null}

          {step === 3 ? (
            <div className="space-y-4">
              <ReviewRow label="Title" value={values.title} />
              <ReviewRow label="Category" value={CATEGORY_LABELS[values.category as ReportCategory]} />
              <ReviewRow label="Description" value={values.description} />
              <ReviewRow label="Area" value={values.landmark || 'Not provided'} />
              <ReviewRow label="Coordinates" value={selected ? `${selected.latitude.toFixed(5)}, ${selected.longitude.toFixed(5)}` : 'Missing'} />
              <ReviewRow label="Image" value={file ? file.name : 'No image attached'} />
              {selected ? <IssueMap selected={selected} height={240} /> : null}
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="Review evidence" className="max-h-48 rounded-xl object-cover" />
              ) : null}
            </div>
          ) : null}

          {progress !== null && form.formState.isSubmitting ? <p className="text-sm text-muted">Upload progress: {progress}%</p> : null}
          {error ? <p className="text-sm text-red-700">{error}</p> : null}

          <div className="flex flex-wrap justify-between gap-2 pt-2">
            <Button type="button" variant="outline" disabled={step === 0} onClick={() => setStep((value) => value - 1)}>
              Back
            </Button>
            {step < STEPS.length - 1 ? (
              <Button type="button" onClick={() => void nextStep()}>Continue</Button>
            ) : (
              <Button type="button" disabled={form.formState.isSubmitting} onClick={() => void submit()}>
                {form.formState.isSubmitting ? 'Submitting…' : 'Submit report'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label>
        {label}
        {required ? <span className="text-red-700"> *</span> : null}
      </Label>
      {children}
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
      {error ? <p className="mt-1 text-xs text-red-700">{error}</p> : null}
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 text-sm text-navy">{value}</p>
    </div>
  );
}
