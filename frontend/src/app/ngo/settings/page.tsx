'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';

export default function NgoSettingsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="NGO settings"
        description="Manage account security, organization details, and donation publishing from the related pages."
      />
      <Card>
        <CardHeader><CardTitle>Account and organization</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link href="/ngo/profile">Account profile</Link></Button>
          <Button asChild variant="outline"><Link href="/ngo/organization">Organization profile</Link></Button>
          <Button asChild variant="outline"><Link href="/ngo/bank-details">Donation details</Link></Button>
          <Button asChild variant="outline"><Link href="/ngo/notifications">Notifications</Link></Button>
        </CardContent>
      </Card>
      <p className="text-sm text-muted">
        Donation details stay hidden from the public directory until an administrator approves them. WaterWatch does not process payments.
      </p>
    </div>
  );
}
