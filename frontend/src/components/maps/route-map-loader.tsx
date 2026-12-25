'use client';

import dynamic from 'next/dynamic';
import { LoadingState } from '@/components/shared/states';

const RouteMap = dynamic(() => import('./route-map'), {
  ssr: false,
  loading: () => <LoadingState label="Loading route map…" />,
});

export default RouteMap;
