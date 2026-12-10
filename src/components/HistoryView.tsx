import React from 'react';
import { Trash2, ArrowUpRight } from 'lucide-react';
import type { SavedCampaign } from '../types';

interface HistoryViewProps {
  campaigns: SavedCampaign[];
  onLoadCampaign: (campaign: SavedCampaign) => void;
  onDeleteCampaign: (id: string) => void;
}

export function HistoryView({
  campaigns,
  onLoadCampaign,
  onDeleteCampaign,
}: HistoryViewProps) {
  if (campaigns.length === 0) {
    return (
      <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl p-10 text-center shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
        <h2 className="text-base font-bold text-slate-900">Belum Ada Riwayat Kampanye</h2>
        <p className="text-sm text-slate-600 mt-1.5 max-w-md mx-auto leading-relaxed">
          Setiap paket konten yang selesai dibuat akan tersimpan otomatis di browser ini supaya
          bisa dibuka kembali kapan saja.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl overflow-hidden shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
      <div className="px-5 sm:px-6 py-4 border-b border-slate-200/60 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Riwayat Kampanye Tersimpan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {campaigns.length} kampanye tersimpan di perangkat ini
          </p>
        </div>
      </div>
      <div className="divide-y divide-slate-200/50">
        {campaigns.map((item) => {
          const dateStr = new Date(item.createdAt).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });
          const targetCount = item.result?.[0]?.campaigns_by_target?.length || 0;
          return (
            <div
              key={item.id}
              className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/60 transition-colors"
            >
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {item.productName}
                </h3>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-1 tabular-nums">
                  <span>{item.platformFocus}</span>
                  <span aria-hidden="true">·</span>
                  <span>{targetCount} target audiens</span>
                  <span aria-hidden="true">·</span>
                  <span>{dateStr}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onLoadCampaign(item)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[48px] text-xs font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-2xl transition-all whitespace-nowrap cursor-pointer"
                >
                  <span>Buka Paket</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCampaign(item.id)}
                  aria-label={`Hapus ${item.productName}`}
                  className="min-w-[48px] min-h-[48px] flex items-center justify-center text-slate-500 hover:text-slate-900 bg-white/75 border border-slate-200/70 rounded-2xl transition-colors cursor-pointer active:scale-[0.98]"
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
