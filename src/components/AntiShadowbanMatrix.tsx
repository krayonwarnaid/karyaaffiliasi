import React from 'react';
import { ShieldCheck, AlertTriangle } from 'lucide-react';
import type { TargetCampaign } from '../types';
import {
  calculateLexicalUniqueness,
  countWords,
  estimateReadingSeconds,
  findClichesInText,
  getFirstThreeWords,
} from '../utils/textAudit';

interface AntiShadowbanMatrixProps {
  campaigns: TargetCampaign[];
}

export function AntiShadowbanMatrix({ campaigns }: AntiShadowbanMatrixProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl p-5 sm:p-6 shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
        <h3 className="text-sm sm:text-base font-bold text-slate-900">
          Cek Aman &amp; Variasi Skrip (Anti-Shadowban)
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
          Memastikan kalimat pembuka, teks layar, dan gaya bahasa tiap target pembeli berbeda
          jelas sehingga aman diunggah berulang untuk satu keranjang produk.
        </p>
      </div>

      {/* Mobile Card List (< md) to avoid awkward horizontal scroll on phones */}
      <div className="md:hidden flex flex-col gap-3">
        {campaigns.map((item, idx) => {
          const narration = item?.video_script?.spoken_narration_full || '';
          const words = countWords(narration);
          const duration =
            item?.video_script?.estimated_duration_sec || estimateReadingSeconds(words);
          const uniqueness = calculateLexicalUniqueness(item, idx, campaigns);
          const cliches = findClichesInText(
            `${narration} ${item?.captions?.tiktok_shopee || ''} ${item?.captions?.instagram_reels || ''}`
          );
          const firstHook = item?.hooks?.[0]?.text || narration;
          const targetName = item?.target_audience || 'Target Pembeli';

          return (
            <div
              key={`${targetName}-${idx}`}
              className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-2xl p-4 shadow-[0_8px_32px_rgba(15,23,42,0.06)] flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900">{targetName}</h4>
                <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                  Unik {uniqueness}%
                </span>
              </div>
              <p className="text-xs text-slate-700">
                <span className="font-semibold text-slate-500">Pembuka: </span>"
                {getFirstThreeWords(firstHook)}..."
              </p>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60 text-xs tabular-nums">
                <span className="font-mono text-slate-600">
                  {words} kata · ~{duration} dtk
                </span>
                {cliches.length === 0 ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Lolos kata kaku</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Ada kata kaku ({cliches.length})</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table (>= md) */}
      <div className="hidden md:block bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl overflow-hidden shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/70 bg-white/50 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5 whitespace-nowrap">Target Pembeli</th>
                <th className="py-3.5 px-4 whitespace-nowrap">3 Kata Pembuka</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Teks Layar</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Kata</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Durasi</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Variasi Kata</th>
                <th className="py-3.5 px-5 whitespace-nowrap">Cek Kata Kaku</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50 text-sm">
              {campaigns.map((item, idx) => {
                const narration = item?.video_script?.spoken_narration_full || '';
                const words = countWords(narration);
                const duration =
                  item?.video_script?.estimated_duration_sec || estimateReadingSeconds(words);
                const uniqueness = calculateLexicalUniqueness(item, idx, campaigns);
                const cliches = findClichesInText(
                  `${narration} ${item?.captions?.tiktok_shopee || ''} ${item?.captions?.instagram_reels || ''}`
                );
                const firstHook = item?.hooks?.[0]?.text || narration;
                const targetName = item?.target_audience || 'Target Pembeli';

                return (
                  <tr
                    key={`${targetName}-${idx}`}
                    className="hover:bg-white/60 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-900 whitespace-nowrap">
                      {targetName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-800 max-w-[220px] truncate">
                      "{getFirstThreeWords(firstHook)}..."
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-[220px] truncate">
                      {item?.video_script?.on_screen_text || '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {words} kata
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      ~{duration} dtk
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {uniqueness}%
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      {cliches.length === 0 ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>Aman</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Ada kata kaku ({cliches.length})</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
