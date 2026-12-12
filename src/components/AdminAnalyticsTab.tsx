import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Crown,
  Database,
  Eye,
  Flame,
  Loader2,
  MessageCircle,
  RefreshCw,
  ShoppingBag,
  TrendingDown,
  UserPlus,
  Users,
} from 'lucide-react';
import type { SiteContent } from '../types';
import {
  ANALYTICS_SQL_SCRIPT,
  fetchAnalyticsDashboard,
  type AnalyticsDashboardData,
  type AnalyticsTimeRange,
} from '../lib/analytics';

interface AdminAnalyticsTabProps {
  siteContent: SiteContent;
  onQuickActivate: (email: string) => void;
}

const RANGE_OPTIONS: Array<{ id: AnalyticsTimeRange; label: string }> = [
  { id: 'today', label: 'Hari Ini' },
  { id: '7d', label: '7 Hari Terakhir' },
  { id: 'all', label: 'Semua Waktu' },
];

function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`;
}

function formatRelativeTime(iso: string): string {
  const ms = new Date(iso).getTime();
  if (!Number.isFinite(ms)) return '-';
  const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  return new Date(ms).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

export function AdminAnalyticsTab({
  siteContent,
  onQuickActivate,
}: AdminAnalyticsTabProps) {
  const [range, setRange] = useState<AnalyticsTimeRange>('7d');
  const [data, setData] = useState<AnalyticsDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showSql, setShowSql] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const loadAnalytics = useCallback(
    async (selectedRange: AnalyticsTimeRange) => {
      setIsLoading(true);
      try {
        const result = await fetchAnalyticsDashboard(selectedRange, siteContent);
        setData(result);
        if (result.supabaseTableMissing) {
          setShowSql(true);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [siteContent]
  );

  useEffect(() => {
    void loadAnalytics(range);
  }, [range, loadAnalytics]);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(ANALYTICS_SQL_SCRIPT);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const maxFunnelCount = data
    ? Math.max(1, ...data.funnel.map((stage) => stage.count))
    : 1;

  return (
    <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-4 sm:gap-5 bg-[#F8FAFC]">
      {/* Filter Rentang Waktu & Refresh */}
      <div className="flex items-center justify-between gap-2">
        <div
          className="flex-1 grid grid-cols-3 gap-1 p-1 bg-slate-900/5 rounded-2xl border border-white/80"
          role="tablist"
          aria-label="Filter rentang waktu analitik"
        >
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRange(opt.id)}
                className={`min-h-[38px] px-2 text-[11px] sm:text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap truncate ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void loadAnalytics(range)}
          disabled={isLoading}
          aria-label="Muat ulang data analitik"
          className="w-10 h-10 rounded-2xl bg-white border border-slate-200/80 text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50 shadow-xs transition-all active:scale-[0.96]"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Setup SQL notice when analytics_events table hasn't been created yet */}
      {data?.usingLocalFallback && (
        <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200/80 flex items-start gap-2.5 text-xs text-amber-950">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1 leading-relaxed">
            <span className="font-bold">Tabel Supabase belum terdeteksi.</span> Menampilkan
            catatan sementara dari perangkat ini. Jalankan script SQL{' '}
            <code className="font-mono text-[11px] bg-amber-100 px-1 py-0.5 rounded">
              analytics_events
            </code>{' '}
            di bagian bawah agar semua perangkat terekam terpusat.
          </div>
        </div>
      )}

      {isLoading && !data ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin text-slate-700" />
          <p className="text-xs font-medium">Menyiapkan ringkasan analitik...</p>
        </div>
      ) : data ? (
        <>
          {/* Ringkasan KPI Utama (Grid 2x2) */}
          <section aria-label="Ringkasan KPI Utama" className="grid grid-cols-2 gap-3 sm:gap-3.5">
            {/* KPI 1: Pengunjung Halaman */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-500/10 via-white to-blue-500/10 border border-sky-200/70 shadow-xs flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-semibold text-slate-600 leading-tight">
                  Pengunjung Halaman
                </span>
                <span className="w-7 h-7 rounded-xl bg-sky-100/90 text-sky-700 flex items-center justify-center shrink-0">
                  <Eye className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums tracking-tight">
                  {data.pageViews.toLocaleString('id-ID')}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums truncate">
                  {data.demoOrCtaClicks.toLocaleString('id-ID')} klik demo / CTA
                </p>
              </div>
            </div>

            {/* KPI 2: Total Akun Terdaftar */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-500/10 via-white to-purple-500/10 border border-indigo-200/70 shadow-xs flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-semibold text-slate-600 leading-tight">
                  Total Akun Terdaftar
                </span>
                <span className="w-7 h-7 rounded-xl bg-indigo-100/90 text-indigo-700 flex items-center justify-center shrink-0">
                  <Users className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums tracking-tight">
                  {data.registeredAccounts.toLocaleString('id-ID')}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums truncate">
                  {data.generateScriptCount.toLocaleString('id-ID')}x generate skrip
                </p>
              </div>
            </div>

            {/* KPI 3: Klik Bayar Winme */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-500/10 via-white to-pink-500/10 border border-rose-200/70 shadow-xs flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-semibold text-slate-600 leading-tight">
                  Klik Bayar Winme
                </span>
                <span className="w-7 h-7 rounded-xl bg-rose-100/90 text-rose-700 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums tracking-tight">
                  {data.checkoutTotal.toLocaleString('id-ID')}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] font-semibold mt-1 tabular-nums">
                  <span className="text-purple-700">SITARGET: {data.checkoutSitarget}</span>
                  <span className="text-slate-300">|</span>
                  <span className="text-rose-700">SIAKTIF: {data.checkoutSiaktif}</span>
                </div>
              </div>
            </div>

            {/* KPI 4: Akun Berbayar Aktif & Estimasi Omzet */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-white to-teal-500/10 border border-emerald-200/70 shadow-xs flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-semibold text-slate-600 leading-tight">
                  Paket Aktif &amp; Omzet
                </span>
                <span className="w-7 h-7 rounded-xl bg-emerald-100/90 text-emerald-700 flex items-center justify-center shrink-0">
                  <Crown className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <p className="font-display text-lg sm:text-2xl font-bold text-emerald-900 tabular-nums tracking-tight truncate">
                  {formatRupiah(data.estimatedRevenue)}
                </p>
                <p className="text-[11px] text-slate-600 font-medium mt-0.5 tabular-nums truncate">
                  {data.activePaidCount} akun aktif
                  {range !== 'all' && data.totalActivePaidNow > data.activePaidCount
                    ? ` (${data.totalActivePaidNow} total)`
                    : ''}
                </p>
              </div>
            </div>
          </section>

          {/* Visualisasi Corong Konversi (Conversion Funnel Bar) */}
          <section className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                  Corong Konversi (Conversion Funnel)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Perjalanan pengunjung hingga menjadi pelanggan aktif
                </p>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/70 tabular-nums">
                Konversi Total: {data.overallConversionRate}%
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {data.funnel.map((stage, idx) => {
                const widthPercent =
                  stage.count === 0
                    ? 0
                    : Math.max(8, Math.round((stage.count / maxFunnelCount) * 100));
                return (
                  <div key={stage.id} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[11px] font-bold text-slate-400 tabular-nums shrink-0">
                          0{idx + 1}
                        </span>
                        <span className="font-semibold text-slate-800 truncate">
                          {stage.label}
                        </span>
                        {stage.isBiggestDropOff && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-[10px] font-bold text-rose-700 whitespace-nowrap shrink-0">
                            <TrendingDown className="w-3 h-3" />
                            <span>Drop-off -{stage.dropOffRate}%</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="font-bold text-slate-900">
                          {stage.count.toLocaleString('id-ID')}
                        </span>
                        {stage.conversionFromPrev !== null && (
                          <span className="text-[11px] font-medium text-slate-500 w-10 text-right">
                            {stage.conversionFromPrev}%
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className={`h-2.5 w-full rounded-full overflow-hidden ${
                        stage.isBiggestDropOff ? 'bg-rose-100/80' : 'bg-slate-100'
                      }`}
                    >
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${stage.barClass} transition-all duration-500`}
                        style={{ width: `${widthPercent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {data.biggestDropOffLabel && (
              <div className="p-3 rounded-2xl bg-rose-50/75 border border-rose-200/70 text-[11px] sm:text-xs text-rose-900 leading-relaxed flex items-start gap-2">
                <TrendingDown className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>
                  Kebocoran terbesar terjadi di tahap{' '}
                  <strong className="font-bold">{data.biggestDropOffLabel}</strong> (
                  <span className="tabular-nums font-bold">-{data.biggestDropOffRate}%</span>).
                </span>
              </div>
            )}

            {data.topSources.length > 0 && (
              <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 mr-1">
                  Sumber trafik:
                </span>
                {data.topSources.map((src) => (
                  <span
                    key={src.source}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-medium text-slate-700 tabular-nums"
                  >
                    <span className="truncate max-w-[140px]">{src.source}</span>
                    <span className="font-bold text-slate-900">({src.count})</span>
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Daftar "Hot Leads" (Siap Follow-Up) */}
          <section className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Flame className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 tracking-tight truncate">
                    Hot Leads (Siap Follow-Up)
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    Klik bayar Winme belum aktif atau token uji coba habis
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200/80 tabular-nums shrink-0">
                {data.hotLeads.length}
              </span>
            </div>

            {data.hotLeads.length === 0 ? (
              <div className="py-7 px-4 text-center rounded-2xl bg-slate-50/80 border border-dashed border-slate-200">
                <p className="text-xs font-semibold text-slate-700">
                  Belum ada Hot Leads pada rentang waktu ini
                </p>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Pengguna yang kehabisan token (0x) atau menekan tombol checkout Winme namun belum
                  aktif akan otomatis muncul di sini.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {data.hotLeads.map((lead) => (
                  <div
                    key={lead.email}
                    className="p-3.5 rounded-2xl bg-slate-50/85 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        title={lead.email}
                        className="text-xs sm:text-sm font-bold text-slate-900 truncate"
                      >
                        {lead.email}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {lead.reason === 'checkout_unpaid' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-100/80 text-rose-800 text-[10px] font-bold">
                            Klik Winme{lead.lastPlanClicked ? ` · ${lead.lastPlanClicked}` : ''}
                            {lead.checkoutCount > 1 ? ` (${lead.checkoutCount}x)` : ''}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-purple-100/80 text-purple-800 text-[10px] font-bold">
                            Token Habis (0x)
                          </span>
                        )}
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          · {formatRelativeTime(lead.lastActivityAt)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                      <a
                        href={lead.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[38px] rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-emerald-800 text-[11px] font-bold transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Sapa via WA</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onQuickActivate(lead.email)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[38px] rounded-xl bg-[#111827] hover:bg-slate-800 text-white text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer active:scale-[0.98]"
                      >
                        <UserPlus className="w-3.5 h-3.5 shrink-0" />
                        <span>Aktifkan Paket</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}

      {/* Script SQL Pembuatan Tabel Supabase */}
      <section className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden shadow-xs">
        <button
          type="button"
          onClick={() => setShowSql((prev) => !prev)}
          aria-expanded={showSql}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 text-xs font-bold text-slate-800 min-w-0">
            <Database className="w-4 h-4 text-slate-500 shrink-0" />
            <span className="truncate">Script SQL Tabel analytics_events (Supabase)</span>
          </span>
          {showSql ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {showSql && (
          <div className="px-4 pb-4 pt-1 border-t border-slate-100 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500 leading-snug">
                Tempel di SQL Editor Supabase lalu klik Run untuk mengaktifkan penyimpanan cloud.
              </p>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition-colors shrink-0 cursor-pointer"
              >
                {copiedSql ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin SQL</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-100 text-[11px] font-mono leading-relaxed overflow-x-auto max-h-60">
              <code>{ANALYTICS_SQL_SCRIPT}</code>
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}
