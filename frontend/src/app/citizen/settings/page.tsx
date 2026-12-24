'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/shared/page-header';
import { KARACHI_AREAS } from '@/lib/constants';
import { requestCurrentPosition } from '@/lib/geolocation';
import { getErrorMessage } from '@/services/api';
import { weatherPreferencesService, type WeatherPreference } from '@/services/weather-preferences.service';

export default function CitizenSettingsPage() {
  const [prefs, setPrefs] = useState<WeatherPreference>({ alertsEnabled: false, locationEnabled: false });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    weatherPreferencesService.get().then(setPrefs).catch((error) => toast.error(getErrorMessage(error)));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      setPrefs(await weatherPreferencesService.update(prefs));
      toast.success('Rain alert preferences saved');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Smart rain alerts" description="Location is optional. WaterWatch does not continuously track you." />
      <Card>
        <CardHeader><CardTitle>Preferences</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={prefs.alertsEnabled} onChange={(event) => setPrefs({ ...prefs, alertsEnabled: event.target.checked })} />
            Enable rain alerts
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={prefs.locationEnabled} onChange={(event) => setPrefs({ ...prefs, locationEnabled: event.target.checked })} />
            Use a selected location for alerts
          </label>
          <div>
            <Label>Area label</Label>
            <Input value={prefs.areaLabel || ''} onChange={(event) => setPrefs({ ...prefs, areaLabel: event.target.value })} />
          </div>
          <div className="flex flex-wrap gap-2">
            {KARACHI_AREAS.map((area) => (
              <button
                key={area.name}
                type="button"
                className="rounded-full bg-slate-100 px-3 py-1 text-xs"
                onClick={() => setPrefs({ ...prefs, locationEnabled: true, latitude: area.latitude, longitude: area.longitude, areaLabel: area.name })}
              >
                {area.name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                try {
                  const position = await requestCurrentPosition();
                  setPrefs({ ...prefs, locationEnabled: true, latitude: position.latitude, longitude: position.longitude, areaLabel: 'Current location' });
                  toast.success('Current location selected for rain alerts');
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : 'Location unavailable');
                }
              }}
            >
              Use current location
            </Button>
            <Button onClick={() => void save()} disabled={saving}>{saving ? 'Saving…' : 'Save preferences'}</Button>
            <Button
              type="button"
              variant="secondary"
              onClick={async () => {
                try {
                  const result = await weatherPreferencesService.testAlert();
                  toast.success(result.created ? 'Rain alert notification created' : 'No new rain alert was needed for the current forecast');
                } catch (error) {
                  toast.error(getErrorMessage(error));
                }
              }}
            >
              Check forecast now
            </Button>
          </div>
          <p className="text-xs text-muted">Coordinates are stored at reduced precision and only if you enable location-based alerts.</p>
        </CardContent>
      </Card>
    </div>
  );
}
