'use client';

import { FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PageHeader } from '@/components/shared/page-header';
import { getErrorMessage } from '@/services/api';
import { ngoService } from '@/services/ngo.service';

export default function NgoOrganizationPage() {
  const [org, setOrg] = useState<Record<string, unknown>>({});

  useEffect(() => {
    ngoService.organization().then(setOrg).catch((error) => toast.error(getErrorMessage(error)));
  }, []);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await ngoService.updateOrganization(form);
      toast.success('Organization updated');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Organization profile" description="Public directory details are shown only after verification." />
      <Card>
        <CardContent>
          <form className="space-y-3" onSubmit={onSubmit}>
            <div>
              <Label>Name</Label>
              <Input name="name" defaultValue={String(org.name || '')} />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea name="description" defaultValue={String(org.description || '')} />
            </div>
            <div>
              <Label>Mission</Label>
              <Textarea name="mission" defaultValue={String(org.mission || '')} />
            </div>
            <div>
              <Label>Phone</Label>
              <Input name="phone" defaultValue={String(org.phone || '')} />
            </div>
            <div>
              <Label>Website</Label>
              <Input name="website" defaultValue={String(org.website || '')} />
            </div>
            <div>
              <Label>Logo</Label>
              <Input name="logo" type="file" accept="image/jpeg,image/png,image/webp" />
            </div>
            <Button>Save organization</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
