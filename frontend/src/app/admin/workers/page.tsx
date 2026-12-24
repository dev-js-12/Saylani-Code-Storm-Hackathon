'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { adminService, usersService } from '@/services/admin.service';
import { getErrorMessage } from '@/services/api';
import type { Report, User } from '@/types/api';

export default function AdminWorkersPage() {
  const [workers, setWorkers] = useState<User[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [workerList, reportList] = await Promise.all([
        usersService.fieldWorkers(),
        adminService.reports({ limit: 100 }),
      ]);
      setWorkers(workerList);
      setReports(reportList.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-navy">Field workers</h1>
      <Card>
        <CardHeader><CardTitle>Create field worker</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Email</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>Password</Label><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <Button
            onClick={async () => {
              try {
                await usersService.createStaff({ ...form, role: 'FIELD_WORKER' });
                toast.success('Field worker created');
                setForm({ name: '', email: '', password: '', phone: '' });
                await load();
              } catch (err) {
                toast.error(getErrorMessage(err));
              }
            }}
          >
            Create worker
          </Button>
        </CardContent>
      </Card>
      {!workers.length ? (
        <EmptyState title="No field workers" description="Create a field worker account to start assigning reports." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {workers.map((worker) => {
            const assigned = reports.filter((report) => {
              const assignedId = typeof report.assignedWorkerId === 'object' ? report.assignedWorkerId?.id || report.assignedWorkerId?._id : report.assignedWorkerId;
              return assignedId === worker.id;
            });
            const active = assigned.filter((report) => ['ASSIGNED', 'IN_PROGRESS'].includes(report.status)).length;
            return (
              <Card key={worker.id}>
                <CardContent>
                  <p className="font-semibold text-navy">{worker.name}</p>
                  <p className="text-sm text-muted">{worker.email}</p>
                  <p className="mt-3 text-sm">Assigned reports: {assigned.length}</p>
                  <p className="text-sm">Active workload: {active}</p>
                  <p className="text-sm">Status: {worker.isActive ? 'Active' : 'Inactive'}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
