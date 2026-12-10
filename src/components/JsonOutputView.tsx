import React, { useState } from 'react';
import { Check, Copy, Download, FileSpreadsheet } from 'lucide-react';
import type { GeneratedCampaignOutput } from '../types';
import { downloadCampaignCsv, downloadCampaignJson } from '../utils/csvExport';

interface JsonOutputViewProps {
  data: GeneratedCampaignOutput;
}

export function JsonOutputView({ data }: JsonOutputViewProps) {
  const [copied, setCopied] = useState(false);
  const formattedJson = JSON.stringify(data, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl overflow-hidden shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-200/60 bg-white/50">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            Simpan Data &amp; Arsip Konten
          </h3>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
            Simpan sebagai file Excel/Spreadsheet untuk arsip jadwal konten atau salin data
            terstruktur.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadCampaignJson(data)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[48px] text-xs font-semibold text-slate-800 bg-white/90 border border-slate-200/80 hover:bg-white active:scale-[0.98] rounded-2xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Unduh .json</span>
          </button>
          <button
            type="button"
            onClick={() => downloadCampaignCsv(data)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[48px] text-xs font-semibold text-slate-900 bg-amber-50/90 border border-amber-200/80 hover:bg-amber-100/80 active:scale-[0.98] rounded-2xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-amber-800" />
            <span>Unduh Excel (.csv)</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[48px] text-xs font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-2xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>Salin Data</span>
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="p-5 sm:p-6 text-xs font-mono text-slate-800 bg-white/40 overflow-x-auto leading-relaxed max-h-[680px]">
        <code>{formattedJson}</code>
      </pre>
    </div>
  );
}
