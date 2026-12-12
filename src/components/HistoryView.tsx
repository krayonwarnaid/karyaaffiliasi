import React from 'react';
import { Trash2, ArrowRight, Clock, History } from 'lucide-react';
import type { SavedCampaign } from '../types';
import { formatCampaignDate, getCampaignTargets } from '../utils/campaignHistory';

interface HistoryViewProps {
  campaigns: SavedCampaign[];
  activeCampaignId?: string | null;
  onLoadCampaign: (campaign: SavedCampaign) => void;
  onDeleteCampaign: (id: string) => void;
  onGoToGenerator?: () => void;
}

export function HistoryView({
  campaigns,
  activeCampaignId = null,
  onLoadCampaign,
  onDeleteCampaign,
  onGoToGenerator,
}: HistoryViewProps) {
  if (campaigns.length === 0) {
    return (
      <div className="bg-white/75 backdrop-blur-2xl border border-white/80 rounded-3xl px-6 py-10 sm:p-12 text-center shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
        <div className="w-11 h-11 rounded-2xl bg-slate-900/5 border border-slate-200/70 flex items-center justify-center mx-auto mb-3.5 text-slate-600">
          <History className="w-5 h-5" />
        </div>
        <h2 className="text-base font-bold text-slate-900">Belum Ada Riwayat Kampanye</h2>
        <p className="text-sm text-slate-600 mt-1.5 max-w-md mx-auto leading-relaxed">
          Setiap paket skrip yang selesai dibuat akan tersimpan otomatis di perangkat ini supaya
          bisa kamu buka dan baca ulang kapan saja.
        </p>
        {onGoToGenerator && (
          <button
            type="button"
            onClick={onGoToGenerator}
            className="mt-5 inline-flex items-center justify-center gap-1.5 px-5 min-h-[46px] text-xs font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-2xl transition-all cursor-pointer shadow-sm"
          >
            <span>Buat Skrip Pertama</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl overflow-hidden shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200/60 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Riwayat Kampanye Tersimpan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {campaigns.length} kampanye · Ketuk kartu mana saja untuk membuka skrip
          </p>
        </div>
      </div>

      <div className="p-3 sm:p-4 flex flex-col gap-2.5 sm:gap-3">
        {campaigns.map((item) => {
          const productTitle =
            item?.productName?.trim() ||
            item?.result?.[0]?.product_summary?.product_name ||
            'Produk Pilihan';
          const platformLabel = item?.platformFocus || 'Semua Platform';
          const dateStr = formatCampaignDate(item?.createdAt);
          const targets = getCampaignTargets(item);
          const targetCount = targets.length;
          const isActive = Boolean(activeCampaignId && activeCampaignId === item.id);
          const previewText =
            item?.productDetails?.trim() ||
            item?.result?.[0]?.product_summary?.core_selling_point ||
            '';

          const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onLoadCampaign(item);
            }
          };

          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => onLoadCampaign(item)}
              onKeyDown={handleCardKeyDown}
              aria-label={`Buka skrip ${productTitle}`}
              className={`group w-full text-left rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 cursor-pointer transition-all duration-200 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/40 ${
                isActive
                  ? 'bg-white border-slate-900/25 shadow-[0_6px_24px_rgba(15,23,42,0.08)]'
                  : 'bg-white/75 hover:bg-white border-slate-200/70 hover:border-slate-300 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(15,23,42,0.07)]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <h3 className="text-sm sm:text-[15px] font-bold text-slate-900 group-hover:text-slate-950 break-words leading-snug">
                    {productTitle}
                  </h3>
                  {isActive && (
                    <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-800 bg-emerald-100/80 border border-emerald-200/80 px-2 py-0.5 rounded-md shrink-0">
                      Sedang dibuka
                    </span>
                  )}
                </div>

                {previewText && (
                  <p className="text-xs text-slate-600 mt-1 line-clamp-1 break-words">
                    {previewText}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs text-slate-500 mt-2 tabular-nums">
                  <span className="font-medium text-slate-700">{platformLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{targetCount} target audiens</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{dateStr}</span>
                  </span>
                </div>

                {targets.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                    {targets.slice(0, 3).map((label, idx) => (
                      <span
                        key={`${item.id}-target-${idx}`}
                        className="text-[11px] font-medium text-slate-600 bg-slate-100/90 border border-slate-200/60 px-2 py-0.5 rounded-lg max-w-[190px] truncate"
                      >
                        {label}
                      </span>
                    ))}
                    {targets.length > 3 && (
                      <span className="text-[11px] font-medium text-slate-500 px-1">
                        +{targets.length - 3} lainnya
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 pt-1 sm:pt-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onLoadCampaign(item);
                  }}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 min-h-[46px] text-xs font-semibold text-white bg-[#111827] group-hover:bg-slate-800 active:scale-[0.98] rounded-xl sm:rounded-2xl transition-all whitespace-nowrap cursor-pointer shadow-xs"
                >
                  <span>Buka Skrip →</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteCampaign(item.id);
                  }}
                  aria-label={`Hapus ${productTitle}`}
                  title={`Hapus ${productTitle}`}
                  className="min-w-[46px] min-h-[46px] flex items-center justify-center text-slate-500 hover:text-rose-700 hover:bg-rose-50 hover:border-rose-200 bg-white border border-slate-200/80 rounded-xl sm:rounded-2xl transition-colors cursor-pointer active:scale-[0.98] shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
