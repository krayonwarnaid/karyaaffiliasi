import { ADMIN_EMAIL } from '../data/siteContent';
import { isSubscriptionActive, supabase } from './supabase';
import type { SiteContent } from '../types';

export type AnalyticsEventName =
  | 'page_view'
  | 'click_demo_or_cta'
  | 'signup_login'
  | 'generate_script'
  | 'click_checkout';

export type AnalyticsTimeRange = 'today' | '7d' | 'all';

export interface AnalyticsEventRecord {
  id: string;
  event_name: AnalyticsEventName;
  user_email: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface FunnelStage {
  id: string;
  label: string;
  count: number;
  conversionFromPrev: number | null;
  conversionFromTop: number;
  dropOffCount: number;
  dropOffRate: number;
  isBiggestDropOff: boolean;
  barClass: string;
}

export interface HotLeadItem {
  email: string;
  reason: 'checkout_unpaid' | 'quota_exhausted';
  lastPlanClicked: 'SITARGET' | 'SIAKTIF' | null;
  checkoutCount: number;
  freeTokensLeft: number | null;
  lastActivityAt: string;
  whatsappUrl: string;
  hasDirectPhone: boolean;
}

export interface AnalyticsDashboardData {
  usingLocalFallback: boolean;
  supabaseTableMissing: boolean;
  pageViews: number;
  demoOrCtaClicks: number;
  registeredAccounts: number;
  signupLoginEvents: number;
  generateScriptCount: number;
  checkoutTotal: number;
  checkoutSitarget: number;
  checkoutSiaktif: number;
  activePaidCount: number;
  totalActivePaidNow: number;
  activeSitargetCount: number;
  activeSiaktifCount: number;
  estimatedRevenue: number;
  overallConversionRate: number;
  biggestDropOffLabel: string | null;
  biggestDropOffRate: number;
  topSources: Array<{ source: string; count: number }>;
  funnel: FunnelStage[];
  hotLeads: HotLeadItem[];
}

const LOCAL_FALLBACK_KEY = 'ka_analytics_events_fallback_v1';
const MAX_LOCAL_EVENTS = 500;

export const ANALYTICS_SQL_SCRIPT = `-- Jalankan script ini di SQL Editor Supabase Anda
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  user_email text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_events_name_created
  on public.analytics_events (event_name, created_at desc);

create index if not exists idx_analytics_events_email
  on public.analytics_events (lower(user_email));

alter table public.analytics_events enable row level security;

-- Izinkan pengunjung & pengguna mencatat event kunci
drop policy if exists "Allow insert analytics events" on public.analytics_events;
create policy "Allow insert analytics events"
  on public.analytics_events
  for insert
  to anon, authenticated
  with check (
    event_name in (
      'page_view',
      'click_demo_or_cta',
      'signup_login',
      'generate_script',
      'click_checkout'
    )
  );

-- Hanya admin resmi yang boleh membaca data analitik
drop policy if exists "Admin read analytics events" on public.analytics_events;
create policy "Admin read analytics events"
  on public.analytics_events
  for select
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = '${ADMIN_EMAIL}');

-- (Opsional) Izinkan admin membaca daftar user_subscriptions untuk KPI & Hot Leads
drop policy if exists "Admin read all user subscriptions" on public.user_subscriptions;
create policy "Admin read all user subscriptions"
  on public.user_subscriptions
  for select
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = '${ADMIN_EMAIL}');`;

function isAdminEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase() === ADMIN_EMAIL;
}

function readLocalEvents(): AnalyticsEventRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AnalyticsEventRecord =>
        Boolean(item && typeof item === 'object' && typeof item.event_name === 'string')
    );
  } catch {
    return [];
  }
}

function saveLocalEvent(event: AnalyticsEventRecord): void {
  try {
    const existing = readLocalEvents();
    const next = [event, ...existing].slice(0, MAX_LOCAL_EVENTS);
    localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = (error.code || '').toUpperCase();
  const msg = (error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('relation')
  );
}

export function getReferralMetadata(): Record<string, unknown> {
  const meta: Record<string, unknown> = {};
  try {
    const params = new URLSearchParams(window.location.search);
    const keys = ['ref', 'utm_source', 'utm_medium', 'utm_campaign'] as const;
    for (const key of keys) {
      const value = params.get(key)?.trim();
      if (value) {
        meta[key] = value.slice(0, 120);
      }
    }
    if (window.location.pathname) {
      meta.path = window.location.pathname.slice(0, 120);
    }
    if (document.referrer) {
      try {
        const refUrl = new URL(document.referrer);
        if (refUrl.hostname && refUrl.hostname !== window.location.hostname) {
          meta.referrer = refUrl.hostname.slice(0, 120);
        }
      } catch {
        // Ignore invalid referrer URL
      }
    }
  } catch {
    // Ignore browser access errors
  }
  return meta;
}

export async function trackEvent(
  eventName: AnalyticsEventName,
  options?: {
    userEmail?: string | null;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  try {
    let resolvedEmail = options?.userEmail ?? null;
    if (resolvedEmail === undefined || options?.userEmail === undefined) {
      const { data } = await supabase.auth.getSession();
      resolvedEmail = data.session?.user?.email ?? null;
    }

    const normalizedEmail = resolvedEmail ? resolvedEmail.trim().toLowerCase() : null;
    if (isAdminEmail(normalizedEmail)) {
      return;
    }

    const record: AnalyticsEventRecord = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      event_name: eventName,
      user_email: normalizedEmail,
      metadata: options?.metadata ?? {},
      created_at: new Date().toISOString(),
    };

    const { error } = await supabase.from('analytics_events').insert({
      event_name: record.event_name,
      user_email: record.user_email,
      metadata: record.metadata,
      created_at: record.created_at,
    });

    if (error) {
      saveLocalEvent(record);
    }
  } catch {
    // Never interrupt application flow for analytics
    const fallbackEmail = options?.userEmail ? options.userEmail.trim().toLowerCase() : null;
    if (!isAdminEmail(fallbackEmail)) {
      saveLocalEvent({
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        event_name: eventName,
        user_email: fallbackEmail,
        metadata: options?.metadata ?? {},
        created_at: new Date().toISOString(),
      });
    }
  }
}

export function trackEventWithTimeout(
  eventName: AnalyticsEventName,
  options?: {
    userEmail?: string | null;
    metadata?: Record<string, unknown>;
  },
  timeoutMs = 350
): Promise<void> {
  return Promise.race([
    trackEvent(eventName, options),
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

function getRangeStartMs(range: AnalyticsTimeRange): number | null {
  if (range === 'all') return null;
  const now = new Date();
  if (range === 'today') {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  }
  return now.getTime() - 7 * 24 * 60 * 60 * 1000;
}

function isWithinRange(iso: string | null | undefined, rangeStartMs: number | null): boolean {
  if (rangeStartMs === null) return true;
  if (!iso) return false;
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) && ms >= rangeStartMs;
}

function parseRupiahPrice(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const digits = raw.replace(/[^\d]/g, '');
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function resolvePlanCode(metadata: Record<string, unknown>): 'SITARGET' | 'SIAKTIF' | null {
  const raw = String(
    metadata.plan_code || metadata.plan_name || metadata.plan_type || ''
  ).toUpperCase();
  if (raw.includes('SITARGET') || raw.includes('15')) return 'SITARGET';
  if (raw.includes('SIAKTIF') || raw.includes('30')) return 'SIAKTIF';
  return null;
}

function resolveSubscriptionPlan(planType: unknown): 'SITARGET' | 'SIAKTIF' {
  const raw = String(planType || '').toLowerCase();
  if (raw.includes('15') || raw.includes('sitarget')) return 'SITARGET';
  return 'SIAKTIF';
}

function normalizeWhatsappDigits(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const digits = raw.replace(/[^\d]/g, '');
  if (digits.length < 9) return null;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

function buildFollowUpWhatsappUrl(
  email: string,
  reason: HotLeadItem['reason'],
  planClicked: 'SITARGET' | 'SIAKTIF' | null,
  phoneDigits: string | null
): string {
  const text =
    reason === 'checkout_unpaid'
      ? `Halo Kak! Saya admin KaryaAfiliasi. Saya lihat akun ${email} tadi sempat cek pembayaran paket ${planClicked || 'Pro'} via Winme. Ada kendala saat checkout QRIS/E-Wallet? Kalau butuh dibantu aktivasi cepat, balas chat ini ya Kak.`
      : `Halo Kak! Saya admin KaryaAfiliasi. Keren banget uji coba gratis untuk akun ${email} sudah terpakai habis. Kalau mau lanjut bikin skrip jualan harian tanpa batas (mulai Rp39rb), boleh banget saya bantu kirim link aktivasinya ya Kak.`;
  const encoded = encodeURIComponent(text);
  return phoneDigits ? `https://wa.me/${phoneDigits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

interface NormalizedAccountRow {
  key: string;
  email: string | null;
  phoneDigits: string | null;
  freeTokensLeft: number | null;
  validUntil: string | null;
  planType: string | null;
  isPaid: boolean;
  createdAt: string | null;
  updatedAt: string | null;
}

function normalizeAccountRows(rows: Record<string, unknown>[]): NormalizedAccountRow[] {
  const result: NormalizedAccountRow[] = [];
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const emailRaw =
      typeof row.email === 'string'
        ? row.email
        : typeof row.user_email === 'string'
          ? row.user_email
          : null;
    const email = emailRaw ? emailRaw.trim().toLowerCase() : null;
    if (isAdminEmail(email)) continue;

    const idRaw = row.user_id ?? row.id ?? email ?? `row-${i}`;
    const validUntil = typeof row.valid_until === 'string' ? row.valid_until : null;
    const isPaid =
      typeof row.is_subscribed === 'boolean' ? row.is_subscribed : isSubscriptionActive(validUntil);
    const tokensRaw = row.free_tokens_left;
    const freeTokensLeft =
      typeof tokensRaw === 'number' && Number.isFinite(tokensRaw) ? Math.max(0, tokensRaw) : null;
    const phoneDigits = normalizeWhatsappDigits(
      row.whatsapp ?? row.phone ?? row.phone_number ?? row.no_wa
    );

    result.push({
      key: String(idRaw),
      email,
      phoneDigits,
      freeTokensLeft,
      validUntil,
      planType: typeof row.plan_type === 'string' ? row.plan_type : null,
      isPaid,
      createdAt: typeof row.created_at === 'string' ? row.created_at : null,
      updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
    });
  }
  return result;
}

export async function fetchAnalyticsDashboard(
  range: AnalyticsTimeRange,
  siteContent: SiteContent
): Promise<AnalyticsDashboardData> {
  const rangeStartMs = getRangeStartMs(range);

  const [eventsRes, subsRes, profilesRes] = await Promise.all([
    supabase
      .from('analytics_events')
      .select('id, event_name, user_email, metadata, created_at')
      .order('created_at', { ascending: false })
      .limit(2000),
    supabase.from('user_subscriptions').select('*').limit(1000),
    supabase.from('profiles').select('*').limit(1000),
  ]);

  let usingLocalFallback = false;
  let supabaseTableMissing = false;
  let allEvents: AnalyticsEventRecord[] = [];

  if (eventsRes.error) {
    usingLocalFallback = true;
    supabaseTableMissing = isMissingTableError(eventsRes.error);
    allEvents = readLocalEvents();
  } else {
    allEvents = (eventsRes.data || []) as AnalyticsEventRecord[];
  }

  // Exclude admin events defensively
  const cleanEvents = allEvents.filter((evt) => !isAdminEmail(evt.user_email));
  const rangedEvents = cleanEvents.filter((evt) => isWithinRange(evt.created_at, rangeStartMs));

  // Merge subscriptions & profiles if available
  const accountMap = new Map<string, NormalizedAccountRow>();
  if (!profilesRes.error && Array.isArray(profilesRes.data)) {
    for (const acc of normalizeAccountRows(profilesRes.data as Record<string, unknown>[])) {
      accountMap.set(acc.key, acc);
    }
  }
  if (!subsRes.error && Array.isArray(subsRes.data)) {
    for (const sub of normalizeAccountRows(subsRes.data as Record<string, unknown>[])) {
      const existing = accountMap.get(sub.key);
      if (existing) {
        accountMap.set(sub.key, {
          ...existing,
          email: sub.email || existing.email,
          phoneDigits: sub.phoneDigits || existing.phoneDigits,
          freeTokensLeft: sub.freeTokensLeft ?? existing.freeTokensLeft,
          validUntil: sub.validUntil ?? existing.validUntil,
          planType: sub.planType ?? existing.planType,
          isPaid: sub.isPaid || existing.isPaid,
          createdAt: existing.createdAt || sub.createdAt,
          updatedAt: sub.updatedAt || existing.updatedAt,
        });
      } else {
        accountMap.set(sub.key, sub);
      }
    }
  }
  const accounts = Array.from(accountMap.values());

  // Event metrics within selected range
  let pageViews = 0;
  let demoOrCtaClicks = 0;
  let signupLoginEvents = 0;
  let generateScriptCount = 0;
  let checkoutSitarget = 0;
  let checkoutSiaktif = 0;
  let checkoutOther = 0;

  const loginEmailsInRange = new Set<string>();
  const sourceCounts = new Map<string, number>();

  for (const evt of rangedEvents) {
    const meta = evt.metadata && typeof evt.metadata === 'object' ? evt.metadata : {};
    switch (evt.event_name) {
      case 'page_view': {
        pageViews += 1;
        const src = String(meta.utm_source || meta.ref || meta.referrer || '').trim();
        if (src) {
          sourceCounts.set(src, (sourceCounts.get(src) || 0) + 1);
        }
        break;
      }
      case 'click_demo_or_cta':
        demoOrCtaClicks += 1;
        break;
      case 'signup_login':
        signupLoginEvents += 1;
        if (evt.user_email) {
          loginEmailsInRange.add(evt.user_email.toLowerCase());
        }
        break;
      case 'generate_script':
        generateScriptCount += 1;
        break;
      case 'click_checkout': {
        const plan = resolvePlanCode(meta);
        if (plan === 'SITARGET') checkoutSitarget += 1;
        else if (plan === 'SIAKTIF') checkoutSiaktif += 1;
        else checkoutOther += 1;
        break;
      }
      default:
        break;
    }
  }

  const checkoutTotal = checkoutSitarget + checkoutSiaktif + checkoutOther;

  // Accounts & paid status metrics
  const hasAccountTimestamps = accounts.some((a) => Boolean(a.createdAt));
  const accountsInRange =
    rangeStartMs === null
      ? accounts
      : hasAccountTimestamps
        ? accounts.filter((a) => isWithinRange(a.createdAt || a.updatedAt, rangeStartMs))
        : accounts;

  const uniqueKnownEventEmails = new Set<string>();
  for (const evt of rangedEvents) {
    if (evt.user_email) uniqueKnownEventEmails.add(evt.user_email.toLowerCase());
  }

  const registeredAccounts =
    accounts.length > 0 ? accountsInRange.length : Math.max(loginEmailsInRange.size, uniqueKnownEventEmails.size);

  const allActivePaid = accounts.filter((a) => a.isPaid);
  const rangedActivePaid =
    rangeStartMs === null
      ? allActivePaid
      : allActivePaid.filter((a) => {
          const ts = a.updatedAt || a.createdAt;
          return ts ? isWithinRange(ts, rangeStartMs) : true;
        });

  const price15 = parseRupiahPrice(siteContent.pricing.plan15Price, 39000);
  const price30 = parseRupiahPrice(siteContent.pricing.plan30Price, 59000);

  let activeSitargetCount = 0;
  let activeSiaktifCount = 0;
  for (const paid of rangedActivePaid) {
    if (resolveSubscriptionPlan(paid.planType) === 'SITARGET') {
      activeSitargetCount += 1;
    } else {
      activeSiaktifCount += 1;
    }
  }
  const activePaidCount = rangedActivePaid.length;
  const estimatedRevenue = activeSitargetCount * price15 + activeSiaktifCount * price30;

  // Build conversion funnel
  const loginFunnelCount = Math.max(loginEmailsInRange.size || signupLoginEvents, accountsInRange.length > 0 && signupLoginEvents === 0 ? accountsInRange.length : 0);

  const rawStages = [
    { id: 'visit', label: 'Pengunjung', count: pageViews, barClass: 'from-sky-500 to-blue-600' },
    { id: 'login', label: 'Login Akun', count: loginFunnelCount, barClass: 'from-indigo-500 to-violet-600' },
    { id: 'generate', label: 'Generate Skrip', count: generateScriptCount, barClass: 'from-purple-500 to-fuchsia-600' },
    { id: 'checkout', label: 'Klik Checkout Winme', count: checkoutTotal, barClass: 'from-rose-500 to-pink-600' },
    { id: 'paid', label: 'Paket Aktif', count: activePaidCount, barClass: 'from-emerald-500 to-teal-600' },
  ];

  let biggestDropIdx = -1;
  let biggestDropRate = 0;

  const funnel: FunnelStage[] = rawStages.map((stage, idx) => {
    const prevCount = idx === 0 ? null : rawStages[idx - 1].count;
    let conversionFromPrev: number | null = null;
    let dropOffCount = 0;
    let dropOffRate = 0;

    if (prevCount !== null) {
      if (prevCount > 0) {
        conversionFromPrev = Math.min(100, Math.round((stage.count / prevCount) * 100));
        dropOffCount = Math.max(0, prevCount - stage.count);
        dropOffRate = Math.max(0, 100 - conversionFromPrev);
        if (dropOffCount > 0 && dropOffRate > biggestDropRate) {
          biggestDropRate = dropOffRate;
          biggestDropIdx = idx;
        }
      } else {
        conversionFromPrev = stage.count > 0 ? 100 : 0;
      }
    }

    const conversionFromTop =
      idx === 0
        ? pageViews > 0
          ? 100
          : 0
        : pageViews > 0
          ? Math.min(100, Math.round((stage.count / pageViews) * 100))
          : 0;

    return {
      ...stage,
      conversionFromPrev,
      conversionFromTop,
      dropOffCount,
      dropOffRate,
      isBiggestDropOff: false,
    };
  });

  let biggestDropOffLabel: string | null = null;
  if (biggestDropIdx > 0) {
    funnel[biggestDropIdx].isBiggestDropOff = true;
    biggestDropOffLabel = `${funnel[biggestDropIdx - 1].label} → ${funnel[biggestDropIdx].label}`;
  }

  const overallConversionRate =
    pageViews > 0 ? Number(((activePaidCount / pageViews) * 100).toFixed(1)) : 0;

  // Build Hot Leads (always evaluate across latest status so admin doesn't miss unpaid checkouts)
  const activeEmailSet = new Set(
    allActivePaid.map((a) => a.email).filter((e): e is string => Boolean(e))
  );
  const accountByEmail = new Map<string, NormalizedAccountRow>();
  for (const acc of accounts) {
    if (acc.email) {
      accountByEmail.set(acc.email, acc);
    }
  }

  const leadMap = new Map<string, HotLeadItem>();

  for (const evt of rangedEvents) {
    if (evt.event_name !== 'click_checkout' || !evt.user_email) continue;
    const email = evt.user_email.toLowerCase();
    if (activeEmailSet.has(email) || isAdminEmail(email)) continue;

    const meta = evt.metadata && typeof evt.metadata === 'object' ? evt.metadata : {};
    const planClicked = resolvePlanCode(meta);
    const acc = accountByEmail.get(email);
    const existing = leadMap.get(email);

    if (existing) {
      existing.checkoutCount += 1;
      if (!existing.lastPlanClicked && planClicked) {
        existing.lastPlanClicked = planClicked;
        existing.whatsappUrl = buildFollowUpWhatsappUrl(
          email,
          'checkout_unpaid',
          planClicked,
          acc?.phoneDigits ?? null
        );
      }
    } else {
      leadMap.set(email, {
        email,
        reason: 'checkout_unpaid',
        lastPlanClicked: planClicked,
        checkoutCount: 1,
        freeTokensLeft: acc?.freeTokensLeft ?? null,
        lastActivityAt: evt.created_at,
        whatsappUrl: buildFollowUpWhatsappUrl(
          email,
          'checkout_unpaid',
          planClicked,
          acc?.phoneDigits ?? null
        ),
        hasDirectPhone: Boolean(acc?.phoneDigits),
      });
    }
  }

  for (const acc of accountsInRange) {
    if (!acc.email || acc.isPaid || isAdminEmail(acc.email)) continue;
    if (acc.freeTokensLeft !== null && acc.freeTokensLeft <= 0 && !leadMap.has(acc.email)) {
      leadMap.set(acc.email, {
        email: acc.email,
        reason: 'quota_exhausted',
        lastPlanClicked: null,
        checkoutCount: 0,
        freeTokensLeft: 0,
        lastActivityAt: acc.updatedAt || acc.createdAt || new Date().toISOString(),
        whatsappUrl: buildFollowUpWhatsappUrl(
          acc.email,
          'quota_exhausted',
          null,
          acc.phoneDigits
        ),
        hasDirectPhone: Boolean(acc.phoneDigits),
      });
    }
  }

  const hotLeads = Array.from(leadMap.values())
    .sort((a, b) => {
      if (a.reason !== b.reason) {
        return a.reason === 'checkout_unpaid' ? -1 : 1;
      }
      return new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime();
    })
    .slice(0, 25);

  const topSources = Array.from(sourceCounts.entries())
    .map(([source, count]) => ({ source, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    usingLocalFallback,
    supabaseTableMissing,
    pageViews,
    demoOrCtaClicks,
    registeredAccounts,
    signupLoginEvents,
    generateScriptCount,
    checkoutTotal,
    checkoutSitarget,
    checkoutSiaktif,
    activePaidCount,
    totalActivePaidNow: allActivePaid.length,
    activeSitargetCount,
    activeSiaktifCount,
    estimatedRevenue,
    overallConversionRate,
    biggestDropOffLabel,
    biggestDropOffRate: biggestDropRate,
    topSources,
    funnel,
    hotLeads,
  };
}
