'use client';

import dynamic from 'next/dynamic';
import { LoadingState } from '@/components/shared/states';

const IssueMap = dynamic(() => import('./issue-map'), {
  ssr: false,
  loading: () => <LoadingState label="Loading map…" />,
});

export default IssueMap;
