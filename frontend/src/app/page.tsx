'use client';

import { useEffect, useState } from 'react';
import {
  Bot,
  CloudRain,
  Droplets,
  ShieldCheck,
  Waves,
  Wrench,
} from 'lucide-react';
import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import PublicMapLoader from '@/components/maps/public-map-loader';
import { PublicWeatherPanel } from '@/components/weather/public-weather-panel';
import { NgoLogoCarousel } from '@/components/ngo/logo-carousel';
import Link from 'next/link';
import { FaqAccordion } from '@/components/faq/faq-accordion';
import { ReportIssueButton } from '@/components/reports/report-cta';
import { FadeIn, Reveal } from '@/components/motion/reveal';
import { CATEGORY_LABELS, DEFAULT_MAP_CENTER } from '@/lib/constants';
import { reportsService } from '@/services/reports.service';
import { weatherService } from '@/services/weather.service';
import { ngoService } from '@/services/ngo.service';
import { impactService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';
import type { PublicStats, ReportCategory, WeatherSnapshot } from '@/types/api';

const CATEGORY_CARDS: Array<{ category: ReportCategory; copy: string; icon: typeof Waves }> = [
  { category: 'WATERLOGGING', copy: 'Standing rainwater and flooded streets reported by residents.', icon: Waves },
  { category: 'WATER_LEAKAGE', copy: 'Burst pipes, leaking mains, and visible water loss.', icon: Droplets },
  { category: 'BLOCKED_DRAIN', copy: 'Blocked drains that prevent rainwater from clearing.', icon: Wrench },
  { category: 'WATER_SHORTAGE', copy: 'Interrupted or missing water supply in a neighborhood.', icon: CloudRain },
];

export default function HomePage() {
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [locationLabel, setLocationLabel] = useState('Karachi');

  useEffect(() => {
    reportsService
      .publicStats()
      .then(setStats)
      .catch((err) => setStatsError(getErrorMessage(err)));

    weatherService
      .publicForecast(DEFAULT_MAP_CENTER[0], DEFAULT_MAP_CENTER[1])
      .then(setWeather)
      .catch((err) => setWeatherError(getErrorMessage(err)));
  }, []);

  return (
    <div className="min-h-screen">
      <PublicHeader />

      <section className="hero-mesh civic-grid text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-24">
          <FadeIn>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan">Smart water & rain intelligence</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight md:text-5xl">
              Smarter Water & Rain Intelligence for Safer Communities
            </h1>
            <p className="mt-5 max-w-xl text-base text-slate-200">
              Explore water-related issues, monitor rainfall conditions, and help your community respond faster with AI-powered reporting and location intelligence.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="secondary">
                <Link href="/map">Explore Live Map</Link>
              </Button>
              <ReportIssueButton />
            </div>
            <p className="mt-4 text-sm text-slate-300">Explore the map freely. Sign in only when you want to submit and track your own reports.</p>
          </FadeIn>
          <FadeIn className="rounded-3xl border border-white/10 bg-white/10 p-5 backdrop-blur">
            <p className="text-sm font-medium text-cyan">Public operations snapshot</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <HeroStat label="Public reports" value={stats?.totalPublicReports} />
              <HeroStat label="Open reports" value={stats?.openReports} />
              <HeroStat label="Resolved reports" value={stats?.resolvedReports} />
              <HeroStat label="Karachi weather" value={weather?.temperature !== undefined ? `${weather.temperature}°C` : '—'} />
            </div>
            <p className="mt-4 text-xs text-slate-300">Counts come from the public API. Weather is forecast context, not a flood confirmation.</p>
          </FadeIn>
        </div>
      </section>

      <BusinessSponsorshipSection />
      <TankerProviderSection />

      <section id="map" className="mx-auto max-w-6xl px-4 py-16">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-water">Public map</p>
          <h2 className="mt-2 text-3xl font-semibold text-navy">Explore Water & Rain Conditions Around You</h2>
          <p className="mt-3 max-w-3xl text-sm text-muted">
            View reported water issues, rainfall information, and affected areas across Karachi and other supported locations.
          </p>
        </Reveal>
        <div className="mt-8">
          <PublicMapLoader
            onInspect={(coords, nextWeather) => {
              setLocationLabel(`${coords.latitude.toFixed(3)}, ${coords.longitude.toFixed(3)}`);
              if (nextWeather) {
                setWeather(nextWeather);
                setWeatherError(null);
              }
            }}
          />
        </div>
      </section>

      <section id="weather" className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-water">Weather intelligence</p>
            <h2 className="mt-2 text-3xl font-semibold text-navy">Live rainfall and forecast context</h2>
            <p className="mt-3 max-w-3xl text-sm text-muted">
              Inspect weather for Karachi or any location you select on the map. Reported waterlogging and predicted rainfall are shown as separate layers.
            </p>
          </Reveal>
          <div className="mt-8">
            <PublicWeatherPanel weather={weather} error={weatherError} locationLabel={locationLabel} />
          </div>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-6xl px-4 py-16">
        <Reveal>
          <h2 className="text-3xl font-semibold text-navy">Water issue categories</h2>
          <p className="mt-2 text-sm text-muted">Map colors follow these report categories and resolved status.</p>
        </Reveal>
        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {CATEGORY_CARDS.map((item, index) => (
            <Reveal key={item.category} delay={index * 0.05}>
              <Card className="h-full transition hover:-translate-y-1 hover:shadow-md">
                <CardContent>
                  <item.icon className="h-5 w-5 text-water" />
                  <p className="mt-3 font-semibold text-navy">{CATEGORY_LABELS[item.category]}</p>
                  <p className="mt-2 text-sm text-muted">{item.copy}</p>
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <h2 className="text-3xl font-semibold text-navy">How WaterWatch AI works</h2>
          </Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {[
              ['1. Explore', 'Browse the public map and rainfall context without creating an account.'],
              ['2. Report', 'Sign in only when you want to submit a located water issue with optional evidence.'],
              ['3. Review', 'Administrators inspect AI suggestions, weather context, and field evidence.'],
              ['4. Resolve', 'Field workers update progress and citizens track status history.'],
            ].map(([title, copy], index) => (
              <Reveal key={title} delay={index * 0.05}>
                <div className="rounded-3xl bg-slate-50 p-5">
                  <p className="font-semibold text-navy">{title}</p>
                  <p className="mt-2 text-sm text-muted">{copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-16 lg:grid-cols-2">
        <Reveal>
          <div className="rounded-3xl bg-navy p-8 text-white">
            <Bot className="h-6 w-6 text-cyan" />
            <h2 className="mt-4 text-2xl font-semibold">AI-powered report analysis</h2>
            <p className="mt-3 text-sm leading-6 text-slate-200">
              After a citizen submits a report, the backend can suggest a category, summary, and priority. These results help administrators review cases faster. They remain advisory and require human confirmation.
            </p>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="rounded-3xl border border-border bg-white p-8">
            <ShieldCheck className="h-6 w-6 text-teal" />
            <h2 className="mt-4 text-2xl font-semibold text-navy">Why WaterWatch AI</h2>
            <ul className="mt-4 space-y-2 text-sm text-muted">
              <li>Public exploration without forced signup.</li>
              <li>Clear separation of citizen reports and weather forecasts.</li>
              <li>Role-based tools for citizens, admins, field workers, NGOs, businesses, and tanker providers.</li>
              <li>Location intelligence for Karachi and other supported areas.</li>
            </ul>
          </div>
        </Reveal>
      </section>

      <section id="ngos" className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <h2 className="text-3xl font-semibold text-navy">NGO directory</h2>
            <p className="mt-2 text-sm text-muted">Browse community organizations working on water, drainage, and rain preparedness across Karachi.</p>
          </Reveal>
          <div className="mt-8">
            <NgoLogoCarousel />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="outline"><Link href="/ngos">Browse NGOs</Link></Button>
            <Button asChild variant="outline"><Link href="/funding">View funding information</Link></Button>
          </div>
          <FeaturedNgos />
        </div>
      </section>

      <section id="rain-alerts" className="mx-auto grid max-w-6xl gap-6 px-4 py-16 lg:grid-cols-2">
        <Reveal>
          <div className="rounded-3xl bg-navy p-8 text-white">
            <h2 className="text-2xl font-semibold">Smart Rain Alerts</h2>
            <p className="mt-3 text-sm leading-6 text-slate-200">
              Signed-in citizens can optionally enable location-based rain alerts. Forecasts are never treated as confirmed flooding.
            </p>
            <Button asChild className="mt-6" variant="secondary"><Link href="/login">Enable alerts after sign-in</Link></Button>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="rounded-3xl border border-border bg-white p-8">
            <h2 className="text-2xl font-semibold text-navy">Nearby rain essentials</h2>
            <p className="mt-3 text-sm text-muted">
              Find hardware stores, clothing shops, and other OpenStreetMap businesses that may sell rain protection. Inventory is not claimed unless verified.
            </p>
            <Button asChild className="mt-6"><Link href="/nearby-essentials">Find nearby shops</Link></Button>
          </div>
        </Reveal>
      </section>

      <section id="impact" className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <h2 className="text-3xl font-semibold text-navy">Community impact</h2>
            <p className="mt-2 text-sm text-muted">{stats?.disclaimer || 'Statistics appear only when the public API returns live counts.'}</p>
          </Reveal>
          {statsError ? <p className="mt-4 text-sm text-red-700">{statsError}</p> : null}
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <ImpactCard label="Public reports" value={stats?.totalPublicReports} />
            <ImpactCard label="Open submissions" value={stats?.openReports} />
            <ImpactCard label="Resolved submissions" value={stats?.resolvedReports} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <Reveal>
          <div className="rounded-[2rem] bg-gradient-to-r from-navy to-water px-6 py-10 text-white md:px-10">
            <h2 className="text-3xl font-semibold">Facing a Water Problem in Your Area?</h2>
            <p className="mt-3 max-w-2xl text-sm text-slate-100">
              Help improve your community by reporting water leakage, drainage problems, water shortages, or waterlogging.
            </p>
            <p className="mt-3 text-sm text-slate-200">Explore the map freely. Sign in only when you want to submit and track your own reports.</p>
            <div className="mt-6">
              <ReportIssueButton />
            </div>
          </div>
        </Reveal>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <Reveal>
          <div className="rounded-[2rem] border border-border bg-white px-6 py-10 md:px-10">
            <h2 className="text-3xl font-semibold text-navy">NGO invitation</h2>
            <p className="mt-3 max-w-2xl text-sm text-muted">
              Organizations join WaterWatch through a secure administrator invitation. Public users cannot self-register as an NGO, administrator, or field worker.
            </p>
            <div className="mt-6">
              <Button asChild variant="outline"><Link href="/login">NGO sign in</Link></Button>
            </div>
          </div>
        </Reveal>
      </section>

      <section id="faq" className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <h2 className="text-3xl font-semibold text-navy">Frequently asked questions</h2>
          </Reveal>
          <div className="mt-8">
            <FaqAccordion />
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

function HeroStat({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="rounded-2xl bg-white/10 p-4">
      <p className="text-xs uppercase tracking-wide text-slate-300">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value ?? '—'}</p>
    </div>
  );
}

function BusinessSponsorshipSection() {
  const [projects, setProjects] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    impactService.projects({ limit: 3 }).then((result) => setProjects(result.data)).catch(() => setProjects([]));
  }, []);

  return (
    <section className="relative overflow-hidden bg-navy-deep py-16 text-white">
      <div className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: 'url(/demo/project.svg)', backgroundSize: 'cover', backgroundPosition: 'center' }} />
      <div className="relative mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan">Business sponsorship</p>
          <h2 className="mt-3 text-3xl font-semibold md:text-4xl">Are You Running a Business? Help Make a Real Community Impact.</h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-slate-200">
            Discover verified NGO projects working to solve water-related problems in Karachi. Choose a project, connect with the organization and support meaningful work in your community.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="secondary"><Link href="/sponsorship">Explore NGO Projects</Link></Button>
            <Button asChild variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10"><Link href="/register/business">Register Your Business</Link></Button>
          </div>
        </Reveal>
        <div className="grid gap-3">
          {projects.map((project) => (
            <Link key={String(project.id)} href={`/sponsorship/projects/${String(project.id)}`} className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
              <p className="font-medium">{String(project.title)}</p>
              <p className="mt-1 text-xs text-slate-300">{String(project.locationName)} · Verified received funding stays separate from proposed offers</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function TankerProviderSection() {
  return (
    <section className="bg-white py-16">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-water">Water tanker network</p>
          <h2 className="mt-3 text-3xl font-semibold text-navy md:text-4xl">Operate a water tanker? Join the WaterWatch provider network.</h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-muted">
            Register your fleet, list service areas, and receive citizen booking requests after administrator review. Citizens can also search nearby available tankers using live location.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild><Link href="/register/tanker">Register as tanker provider</Link></Button>
            <Button asChild variant="outline"><Link href="/tankers">Search tanker near your area</Link></Button>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="rounded-[2rem] bg-navy p-8 text-white">
            <p className="text-sm font-medium text-cyan">For providers</p>
            <ul className="mt-4 space-y-3 text-sm text-slate-200">
              <li>Create a provider profile with contact details and service areas.</li>
              <li>Add tankers, capacities, and availability from your dashboard.</li>
              <li>Accept or decline booking requests and update delivery status.</li>
              <li>Appear on the public tanker directory after verification.</li>
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function FeaturedNgos() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    ngoService.publicList().then((data) => setItems(data.filter((item) => item.verificationStatus === 'VERIFIED').slice(0, 3))).catch(() => setItems([]));
  }, []);

  if (!items.length) {
    return (
      <p className="mt-6 text-sm text-muted">Featured organizations appear here after an administrator verifies them.</p>
    );
  }

  return (
    <div className="mt-8 grid gap-4 md:grid-cols-3">
      {items.map((item) => (
        <Card key={String(item.slug)}>
          <CardContent>
            {item.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={String(item.logoUrl)} alt={`${String(item.name)} logo`} className="mb-3 h-12 max-w-36 object-contain" />
            ) : null}
            <p className="font-semibold text-navy">{String(item.name)}</p>
            <p className="mt-2 line-clamp-3 text-sm text-muted">{String(item.description || 'Verified community organization.')}</p>
            <Button asChild variant="outline" className="mt-4">
              <Link href={`/ngos/${String(item.slug)}`}>View profile</Link>
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ImpactCard({ label, value }: { label: string; value?: number }) {
  return (
    <Card>
      <CardContent>
        <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
        <p className="mt-2 text-3xl font-semibold text-navy">{value ?? '—'}</p>
      </CardContent>
    </Card>
  );
}
