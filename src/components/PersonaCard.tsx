import React, { useState } from 'react';
import {
  Check,
  Copy,
  RefreshCw,
  Video,
  MessageSquareText,
  AlertTriangle,
  ShieldCheck,
  Type as TypeIcon,
  ChevronDown,
  ChevronUp,
  Lock,
  MonitorPlay,
} from 'lucide-react';
import type { PlatformFilter, TargetCampaign } from '../types';
import {
  calculateLexicalUniqueness,
  countWords,
  estimateReadingSeconds,
  findClichesInText,
} from '../utils/textAudit';

interface PersonaCardProps {
  campaign: TargetCampaign;
  index: number;
  allCampaigns: TargetCampaign[];
  isRegenerating: boolean;
  onRegenerate: (index: number) => void;
  onOpenTeleprompter: (campaign: TargetCampaign) => void;
  onApplyHookToScript: (index: number, hookText: string) => void;
  platformFilter?: PlatformFilter;
  isPro?: boolean;
}

const TELEPROMPTER_LINE_LABELS = [
  'Baris 1 · Hook Pembuka',
  'Baris 2 · Masalah',
  'Baris 3 · Solusi Produk',
  'Baris 4 · Bukti Nyata',
  'Baris 5 · Ajakan Beli',
];

export function PersonaCard({
  campaign,
  index,
  allCampaigns,
  isRegenerating,
  onRegenerate,
  onOpenTeleprompter,
  onApplyHookToScript,
  platformFilter = 'ALL',
  isPro = false,
}: PersonaCardProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showAllCaptions, setShowAllCaptions] = useState(false);

  const fullNarration = campaign?.video_script?.spoken_narration_full || '';
  const actualWords = countWords(fullNarration);
  const actualDuration =
    campaign?.video_script?.estimated_duration_sec || estimateReadingSeconds(actualWords);
  const inWordRange = actualWords >= 42 && actualWords <= 70;
  const cliches = findClichesInText(
    `${fullNarration} ${campaign?.captions?.tiktok_shopee || ''} ${campaign?.captions?.instagram_reels || ''}`
  );
  const uniqueness = calculateLexicalUniqueness(campaign, index, allCampaigns);
  const hooks = campaign?.hooks || [];
  const teleprompterLines = campaign?.video_script?.teleprompter_lines || [];
  const pinnedComments = campaign?.pinned_comments || [];
  const targetAudience = campaign?.target_audience || 'Target Pembeli';

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Ignore clipboard permission failure
    }
  };

  const platformHeaderTag =
    platformFilter === 'TikTok'
      ? 'Format TikTok Shop'
      : platformFilter === 'Shopee'
      ? 'Format Shopee Video'
      : platformFilter === 'Reels'
      ? 'Format Instagram Reels'
      : platformFilter === 'Shorts'
      ? 'Format YouTube Shorts'
      : 'Semua Platform';

  const platformCaptionText =
    platformFilter === 'TikTok'
      ? `Caption TikTok Shop:\n${campaign?.captions?.tiktok_shopee || ''}`
      : platformFilter === 'Shopee'
      ? `Caption Shopee Video:\n${campaign?.captions?.tiktok_shopee || ''}`
      : platformFilter === 'Reels'
      ? `Caption Instagram Reels:\n${campaign?.captions?.instagram_reels || ''}`
      : platformFilter === 'Shorts'
      ? `Caption YouTube Shorts:\n${campaign?.captions?.tiktok_shopee || campaign?.captions?.instagram_reels || ''} #Shorts`
      : `Caption TikTok/Shopee:\n${campaign?.captions?.tiktok_shopee || ''}\n\nCaption IG Reels:\n${campaign?.captions?.instagram_reels || ''}`;

  const fullPackageText = [
    `[${targetAudience} • ${platformHeaderTag}]`,
    `Masalah Pembeli: ${campaign?.pain_point_angle || ''}`,
    `Teks Layar: ${campaign?.video_script?.on_screen_text || ''}`,
    `Naskah Lengkap: ${fullNarration}`,
    `Ide Adegan: ${campaign?.video_script?.visual_direction || ''}`,
    platformCaptionText,
    `Komentar Sematan 1: ${pinnedComments[0] || ''}`,
    `Komentar Sematan 2: ${pinnedComments[1] || ''}`,
  ].join('\n\n');

  return (
    <article className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl p-5 sm:p-6 shadow-[0_8px_32px_rgba(15,23,42,0.06)] flex flex-col gap-5">
      {/* Header Persona */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200/60">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              {targetAudience}
            </h3>
            {platformFilter !== 'ALL' && (
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 shrink-0 ${
                  platformFilter === 'TikTok'
                    ? 'bg-cyan-50 text-cyan-900 border-cyan-200'
                    : platformFilter === 'Shopee'
                    ? 'bg-orange-50 text-orange-900 border-orange-200'
                    : platformFilter === 'Reels'
                    ? 'bg-pink-50 text-pink-900 border-pink-200'
                    : 'bg-red-50 text-red-900 border-red-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    platformFilter === 'TikTok'
                      ? 'bg-cyan-500'
                      : platformFilter === 'Shopee'
                      ? 'bg-orange-500'
                      : platformFilter === 'Reels'
                      ? 'bg-pink-500'
                      : 'bg-red-500'
                  }`}
                />
                <span>
                  {platformFilter === 'TikTok' && 'TikTok Shop'}
                  {platformFilter === 'Shopee' && 'Shopee Video'}
                  {platformFilter === 'Reels' && 'Instagram Reels'}
                  {platformFilter === 'Shorts' && 'YouTube Shorts'}
                </span>
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mt-1 tabular-nums">
            <span>{actualWords} kata</span>
            <span aria-hidden="true">·</span>
            <span>~{actualDuration} detik baca</span>
            <span aria-hidden="true">·</span>
            <span>Variasi unik {uniqueness}%</span>
          </div>
        </div>

        <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-end gap-2">
          <button
            type="button"
            onClick={() => onOpenTeleprompter(campaign)}
            aria-label={
              isPro
                ? `Buka Teleprompter untuk ${targetAudience}`
                : `Teleprompter terkunci, upgrade ke paket SITARGET atau SIAKTIF`
            }
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] text-xs font-semibold rounded-2xl active:scale-[0.98] transition-all cursor-pointer shadow-sm whitespace-nowrap ${
              isPro
                ? 'text-white bg-[#111827] hover:bg-slate-800'
                : 'text-slate-900 bg-amber-50/95 hover:bg-amber-100/90 border border-amber-300/80'
            }`}
          >
            <MonitorPlay className={`w-3.5 h-3.5 shrink-0 ${isPro ? 'text-white' : 'text-amber-700'}`} />
            <span>{isPro ? 'Teleprompter' : 'Teleprompter 🔒'}</span>
            {!isPro && <Lock className="w-3 h-3 text-amber-700 shrink-0 hidden" aria-hidden="true" />}
          </button>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              disabled={isRegenerating}
              onClick={() => onRegenerate(index)}
              className="min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 min-h-[44px] text-xs font-semibold text-slate-800 bg-white/85 border border-slate-200/80 hover:bg-white active:scale-[0.98] disabled:opacity-50 rounded-2xl transition-all whitespace-nowrap cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${isRegenerating ? 'animate-spin' : ''}`}
              />
              <span className="truncate">{isRegenerating ? 'Meracik...' : 'Ganti Gaya'}</span>
            </button>

            <button
              type="button"
              onClick={() => copyText('all', fullPackageText)}
              className="min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 min-h-[44px] text-xs font-semibold text-slate-900 bg-white/85 border border-slate-200/80 hover:bg-white active:scale-[0.98] rounded-2xl transition-all whitespace-nowrap cursor-pointer"
            >
              {copiedField === 'all' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Salin Semua</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Masalah yang Dialami Pembeli */}
      <div className="p-4 rounded-2xl bg-white/60 border border-white/80">
        <span className="block text-xs font-semibold text-slate-500">
          Masalah yang Dialami Pembeli
        </span>
        <p className="text-sm text-slate-900 mt-1 leading-relaxed">
          {campaign?.pain_point_angle || '-'}
        </p>
      </div>

      {/* 3 Hook Variations */}
      <div>
        <span className="block text-xs font-semibold text-slate-800 mb-2.5">
          3 Pilihan Kalimat Pembuka (3 Detik Pertama)
        </span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {hooks.map((hook, hIdx) => (
            <div
              key={hIdx}
              className="p-3.5 rounded-2xl border border-white/80 bg-white/65 flex flex-col justify-between gap-3"
            >
              <div>
                <span className="inline-block text-[11px] font-semibold text-amber-800 bg-amber-100/75 px-2 py-0.5 rounded-md mb-1.5">
                  {hook.type}
                </span>
                <p className="text-xs text-slate-900 leading-relaxed">{hook.text}</p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
                <button
                  type="button"
                  onClick={() => onApplyHookToScript(index, hook.text)}
                  className="min-h-[36px] px-2 text-[11px] font-semibold text-slate-800 hover:text-slate-950 active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  Pakai ke skrip
                </button>
                <button
                  type="button"
                  onClick={() => copyText(`hook-${hIdx}`, hook.text)}
                  className="min-h-[36px] px-2.5 text-[11px] font-semibold text-slate-700 hover:text-slate-950 bg-white/80 border border-slate-200/70 rounded-xl active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  {copiedField === `hook-${hIdx}` ? 'Tersalin!' : 'Salin'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Naskah Lengkap & Teks Layar */}
      <div className="pt-4 border-t border-slate-200/60">
        <div className="flex items-center justify-between gap-3 mb-2.5">
          <h4 className="text-sm font-bold text-slate-900">Naskah Lengkap (Siap Rekam)</h4>
          <button
            type="button"
            onClick={() => copyText('narration', fullNarration)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[48px] text-xs font-semibold text-slate-900 bg-white/85 border border-slate-200/80 hover:bg-white active:scale-[0.98] rounded-2xl whitespace-nowrap cursor-pointer transition-all"
          >
            {copiedField === 'narration' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>Salin Naskah</span>
              </>
            )}
          </button>
        </div>

        <p className="text-sm sm:text-[15px] text-slate-900 leading-relaxed p-4 rounded-2xl border border-white/80 bg-white/75">
          {fullNarration}
        </p>

        {/* Teks di Layar & Ide Adegan */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
          <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80 flex items-start gap-2.5">
            <TypeIcon className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">Teks di Layar Video</span>
                <button
                  type="button"
                  onClick={() => copyText('onscreen', campaign?.video_script?.on_screen_text || '')}
                  className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-slate-950 bg-white/80 border border-slate-200/70 rounded-xl active:scale-[0.98] cursor-pointer"
                >
                  {copiedField === 'onscreen' ? 'Tersalin!' : 'Salin'}
                </button>
              </div>
              <p className="text-xs text-slate-900 font-semibold mt-1 leading-relaxed">
                "{campaign?.video_script?.on_screen_text || '-'}"
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80 flex items-start gap-2.5">
            <Video className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div>
              <span className="block text-xs font-semibold text-slate-700">
                Ide Adegan / Rekam Video
              </span>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                {campaign?.video_script?.visual_direction || '-'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Baris Teleprompter */}
      <div className="pt-4 border-t border-slate-200/60">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-semibold text-slate-800 min-w-0 truncate">
            Urutan 5 Baris Teleprompter
          </span>
          <button
            type="button"
            onClick={() => onOpenTeleprompter(campaign)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all active:scale-[0.98] cursor-pointer ${
              isPro
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-amber-50 text-amber-900 border border-amber-200/90 hover:bg-amber-100/80'
            }`}
          >
            {isPro ? (
              <>
                <MonitorPlay className="w-3 h-3 shrink-0" />
                <span>Mulai Baca</span>
              </>
            ) : (
              <>
                <Lock className="w-3 h-3 text-amber-700 shrink-0" />
                <span>Teleprompter</span>
              </>
            )}
          </button>
        </div>
        <div className="divide-y divide-slate-200/50 border border-white/80 rounded-2xl bg-white/60 overflow-hidden">
          {teleprompterLines.map((line, lineIdx) => (
            <div
              key={lineIdx}
              className="px-4 py-3 grid grid-cols-1 sm:grid-cols-[165px_1fr] gap-1 sm:gap-3 items-baseline text-xs"
            >
              <span className="font-mono font-semibold text-slate-500">
                {TELEPROMPTER_LINE_LABELS[lineIdx] || `Baris ${lineIdx + 1}`}
              </span>
              <span className="text-slate-900 leading-relaxed">{line}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Captions per Platform */}
      <div className="pt-4 border-t border-slate-200/60 flex flex-col gap-3.5">
        {platformFilter === 'TikTok' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-cyan-50/50 border border-cyan-200/80 flex flex-col justify-between gap-3 shadow-xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-cyan-200/60">
              <span className="text-xs font-bold text-cyan-950 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-500" />
                <span>Caption &amp; Format Khusus TikTok Shop</span>
              </span>
              <span className="text-[10px] font-semibold text-cyan-800 bg-cyan-100/80 px-2 py-0.5 rounded-full">
                Keranjang Kuning
              </span>
            </div>
            <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line font-normal">
              {campaign?.captions?.tiktok_shopee || '-'}
            </p>
            <div className="p-2.5 rounded-xl bg-white/80 border border-cyan-100 text-[11px] text-cyan-900 leading-snug">
              💡 <strong>Tips FYP TikTok:</strong> Hook 3 detik pertama jangan pasang logo diam. Langsung pancing rasa penasaran &amp; ingatkan klik keranjang kuning di pojok kiri bawah sebelum detik ke-15.
            </div>
            <button
              type="button"
              onClick={() => copyText('cap-tt', campaign?.captions?.tiktok_shopee || '')}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-1.5 text-xs font-bold text-cyan-950 bg-white hover:bg-cyan-50 border border-cyan-300 active:scale-[0.98] rounded-xl transition-all cursor-pointer shadow-xs"
            >
              {copiedField === 'cap-tt' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Caption TikTok Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Caption TikTok Shop</span>
                </>
              )}
            </button>
          </div>
        )}

        {platformFilter === 'Shopee' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-orange-50/50 border border-orange-200/80 flex flex-col justify-between gap-3 shadow-xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-orange-200/60">
              <span className="text-xs font-bold text-orange-950 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-orange-500" />
                <span>Caption &amp; Format Khusus Shopee Video</span>
              </span>
              <span className="text-[10px] font-semibold text-orange-800 bg-orange-100/80 px-2 py-0.5 rounded-full">
                Keranjang Oranye
              </span>
            </div>
            <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line font-normal">
              {campaign?.captions?.tiktok_shopee || '-'}
            </p>
            <div className="p-2.5 rounded-xl bg-white/80 border border-orange-100 text-[11px] text-orange-900 leading-snug">
              💡 <strong>Tips FYP Shopee Video:</strong> Tekankan klaim voucher gratis ongkir ekstra &amp; diskon live, lalu arahkan penonton klik keranjang oranye di layar video.
            </div>
            <button
              type="button"
              onClick={() => copyText('cap-sp', campaign?.captions?.tiktok_shopee || '')}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-1.5 text-xs font-bold text-orange-950 bg-white hover:bg-orange-50 border border-orange-300 active:scale-[0.98] rounded-xl transition-all cursor-pointer shadow-xs"
            >
              {copiedField === 'cap-sp' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Caption Shopee Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Caption Shopee Video</span>
                </>
              )}
            </button>
          </div>
        )}

        {platformFilter === 'Reels' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-pink-50/50 border border-pink-200/80 flex flex-col justify-between gap-3 shadow-xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-pink-200/60">
              <span className="text-xs font-bold text-pink-950 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-pink-500" />
                <span>Caption &amp; Format Khusus Instagram Reels</span>
              </span>
              <span className="text-[10px] font-semibold text-pink-800 bg-pink-100/80 px-2 py-0.5 rounded-full">
                Bio / DM
              </span>
            </div>
            <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line font-normal">
              {campaign?.captions?.instagram_reels || '-'}
            </p>
            <div className="p-2.5 rounded-xl bg-white/80 border border-pink-100 text-[11px] text-pink-900 leading-snug">
              💡 <strong>Tips FYP Reels:</strong> Pasang audio musik yang sedang trending (ada tanda panah ke atas). Ajak penonton komen "MAU" atau langsung cek link katalog di bio.
            </div>
            <button
              type="button"
              onClick={() => copyText('cap-ig', campaign?.captions?.instagram_reels || '')}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-1.5 text-xs font-bold text-pink-950 bg-white hover:bg-pink-50 border border-pink-300 active:scale-[0.98] rounded-xl transition-all cursor-pointer shadow-xs"
            >
              {copiedField === 'cap-ig' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Caption Reels Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Caption IG Reels</span>
                </>
              )}
            </button>
          </div>
        )}

        {platformFilter === 'Shorts' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-red-50/50 border border-red-200/80 flex flex-col justify-between gap-3 shadow-xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-red-200/60">
              <span className="text-xs font-bold text-red-950 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                <span>Caption &amp; Format Khusus YouTube Shorts</span>
              </span>
              <span className="text-[10px] font-semibold text-red-800 bg-red-100/80 px-2 py-0.5 rounded-full">
                Komentar Tersemat
              </span>
            </div>
            <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line font-normal">
              {campaign?.captions?.tiktok_shopee || campaign?.captions?.instagram_reels || '-'}
              {'\n\n'}🛒 Link pembelian resmi &amp; promo cek di komentar pertama tersemat! #Shorts #ReviewProduk
            </p>
            <div className="p-2.5 rounded-xl bg-white/80 border border-red-100 text-[11px] text-red-900 leading-snug">
              💡 <strong>Tips Algoritma Shorts:</strong> Pasang link afiliasi di komentar pertama dan lakukan pin (sematkan). Tulis judul video yang mengundang rasa ingin tahu.
            </div>
            <button
              type="button"
              onClick={() =>
                copyText(
                  'cap-yt',
                  `${campaign?.captions?.tiktok_shopee || campaign?.captions?.instagram_reels || ''}\n\n🛒 Link produk promo cek komentar tersemat! #Shorts`
                )
              }
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-1.5 text-xs font-bold text-red-950 bg-white hover:bg-red-50 border border-red-300 active:scale-[0.98] rounded-xl transition-all cursor-pointer shadow-xs"
            >
              {copiedField === 'cap-yt' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Caption Shorts Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Caption YouTube Shorts</span>
                </>
              )}
            </button>
          </div>
        )}

        {(platformFilter === 'ALL' || showAllCaptions) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-2xl bg-white/60 border border-white/80 flex flex-col justify-between gap-3">
              <div>
                <span className="block text-xs font-semibold text-slate-800 mb-1.5">
                  Caption TikTok Shop &amp; Shopee Video
                </span>
                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                  {campaign?.captions?.tiktok_shopee || '-'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyText('cap-tt', campaign?.captions?.tiktok_shopee || '')}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 bg-white/90 hover:bg-white border border-slate-200/80 active:scale-[0.98] rounded-2xl transition-all cursor-pointer"
              >
                {copiedField === 'cap-tt' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Caption TikTok/Shopee</span>
                  </>
                )}
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-white/60 border border-white/80 flex flex-col justify-between gap-3">
              <div>
                <span className="block text-xs font-semibold text-slate-800 mb-1.5">
                  Caption Instagram Reels
                </span>
                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                  {campaign?.captions?.instagram_reels || '-'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyText('cap-ig', campaign?.captions?.instagram_reels || '')}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 bg-white/90 hover:bg-white border border-slate-200/80 active:scale-[0.98] rounded-2xl transition-all cursor-pointer"
              >
                {copiedField === 'cap-ig' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Caption IG Reels</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {platformFilter !== 'ALL' && (
          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => setShowAllCaptions((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <span>{showAllCaptions ? 'Sembunyikan format platform lain' : 'Bandingkan dengan caption platform lain'}</span>
              {showAllCaptions ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </div>
        )}
      </div>

      {/* 2 Komentar Sematan */}
      <div className="pt-4 border-t border-slate-200/60">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 mb-2.5">
          <MessageSquareText className="w-3.5 h-3.5 text-slate-500" />
          <span>Komentar Pancingan (Sematkan di Atas)</span>
        </span>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {pinnedComments.map((comment, cIdx) => (
            <div
              key={cIdx}
              className="p-4 rounded-2xl border border-white/80 bg-white/60 flex flex-col justify-between gap-3"
            >
              <p className="text-xs text-slate-800 leading-relaxed">{comment}</p>
              <button
                type="button"
                onClick={() => copyText(`pin-${cIdx}`, comment)}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-800 bg-white/90 hover:bg-white border border-slate-200/80 active:scale-[0.98] rounded-2xl transition-all cursor-pointer"
              >
                {copiedField === `pin-${cIdx}` ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Komentar {cIdx + 1}</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Cek Alami */}
      <div className="pt-3 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
        <span className="text-slate-500">Bahasa santai &amp; natural ala kreator lokal</span>
        <div className="flex items-center gap-3 shrink-0">
          {cliches.length === 0 ? (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Lolos kata kaku</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-amber-800 font-semibold whitespace-nowrap">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Ada kata kaku: {cliches[0]}</span>
            </span>
          )}
          <span className={inWordRange ? 'text-slate-700 font-medium' : 'text-amber-800 font-semibold'}>
            {actualWords} kata ({inWordRange ? 'pas 15–25 detik' : 'sesuaikan durasi'})
          </span>
        </div>
      </div>
    </article>
  );
}
