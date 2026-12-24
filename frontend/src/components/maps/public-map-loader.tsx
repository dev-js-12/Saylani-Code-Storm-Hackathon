'use client';

import dynamic from 'next/dynamic';
import { LoadingState } from '@/components/shared/states';
import type { WeatherSnapshot } from '@/types/api';

const PublicExploreMap = dynamic(() => import('./public-explore-map'), {
  ssr: false,
  loading: () => <LoadingState label="Loading interactive map…" />,
});

export default function PublicMapLoader(props: {
  onInspect?: (coords: { latitude: number; longitude: number }, weather: WeatherSnapshot | null) => void;
}) {
  return <PublicExploreMap {...props} />;
}
