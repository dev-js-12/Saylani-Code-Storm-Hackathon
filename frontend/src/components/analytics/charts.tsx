'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CATEGORY_LABELS, STATUS_LABELS } from '@/lib/constants';

const COLORS = ['#0b1f3a', '#1d6f8a', '#2aa3b8', '#0f766e', '#d97706', '#b42318', '#4f46e5'];

function toChartData(record: Record<string, number>, labels?: Record<string, string>) {
  return Object.entries(record).map(([key, value]) => ({
    name: labels?.[key] || key,
    value,
  }));
}

export function CategoryChart({ data }: { data: Record<string, number> }) {
  const chart = toChartData(data, CATEGORY_LABELS);
  return (
    <Card>
      <CardHeader><CardTitle>Reports by category</CardTitle></CardHeader>
      <CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" hide={chart.length > 4} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="value" fill="#1d6f8a" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function StatusChart({ data }: { data: Record<string, number> }) {
  const chart = toChartData(data, STATUS_LABELS);
  return (
    <Card>
      <CardHeader><CardTitle>Reports by status</CardTitle></CardHeader>
      <CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={chart} dataKey="value" nameKey="name" outerRadius={90} label>
              {chart.map((entry, index) => (
                <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function TrendChart({ data }: { data: Array<{ _id: string; count: number }> }) {
  return (
    <Card>
      <CardHeader><CardTitle>Reports over the last 7 days</CardTitle></CardHeader>
      <CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data.map((item) => ({ date: item._id, count: item.count }))}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Line type="monotone" dataKey="count" stroke="#0f766e" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function PriorityChart({ data }: { data: Record<string, number> }) {
  const chart = toChartData(data);
  return (
    <Card>
      <CardHeader><CardTitle>Priority distribution</CardTitle></CardHeader>
      <CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="value" fill="#0b1f3a" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
