import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlipHorizontal2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import type { TargetCampaign } from '../types';

interface TeleprompterModalProps {
  campaign: TargetCampaign | null;
  onClose: () => void;
}

const LINE_LABELS = [
  '01 · HOOK (0–3 DTK)',
  '02 · MASALAH',
  '03 · SOLUSI PRODUK',
  '04 · BUKTI & KEUNGGULAN',
  '05 · CTA · TUNJUK KERANJANG',
];

const SPEED_OPTIONS = [0.75, 1.0, 1.25] as const;

const FONT_SIZE_STEPS = [
  { px: 24, className: 'text-[24px]' },
  { px: 28, className: 'text-[28px]' },
  { px: 32, className: 'text-[32px]' },
  { px: 36, className: 'text-[36px]' },
  { px: 40, className: 'text-[40px]' },
  { px: 44, className: 'text-[44px]' },
] as const;

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TeleprompterModal({ campaign, onClose }: TeleprompterModalProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);

  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [speed, setSpeed] = useState<(typeof SPEED_OPTIONS)[number]>(1.0);
  const [fontStepIndex, setFontStepIndex] = useState(2); // default 32px (28px-36px range)
  const [mirrored, setMirrored] = useState(false);

  const baseDuration = campaign?.video_script?.estimated_duration_sec || 20;
  const effectiveDuration = Math.max(8, Math.round(baseDuration / speed));

  const lines = useMemo(() => {
    if (!campaign) return [];
    const rawLines = (campaign?.video_script?.teleprompter_lines || [])
      .map((l) => (typeof l === 'string' ? l.trim() : ''))
      .filter(Boolean);
    if (rawLines.length > 0) return rawLines;
    return (campaign?.video_script?.spoken_narration_full || '')
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }, [campaign]);

  const handleReset = useCallback(() => {
    setRunning(false);
    setCountdown(null);
    elapsedRef.current = 0;
    setElapsed(0);
    lastTimestampRef.current = null;
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, []);

  // Reset state whenever modal opens for a new campaign
  useEffect(() => {
    handleReset();
  }, [campaign, handleReset]);

  // Countdown 3-2-1 timer before auto-scroll starts
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      setRunning(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 850);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  // Smooth requestAnimationFrame scroll loop
  useEffect(() => {
    if (!running || !campaign) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastTimestampRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastTimestampRef.current === null) {
        lastTimestampRef.current = now;
      }
      const deltaSec = (now - lastTimestampRef.current) / 1000;
      lastTimestampRef.current = now;

      const nextElapsed = Math.min(effectiveDuration, elapsedRef.current + deltaSec);
      elapsedRef.current = nextElapsed;
      setElapsed(nextElapsed);

      const container = scrollContainerRef.current;
      if (container) {
        const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
        const progress = effectiveDuration > 0 ? nextElapsed / effectiveDuration : 1;
        container.scrollTop = progress * maxScroll;
      }

      if (nextElapsed >= effectiveDuration) {
        setRunning(false);
        lastTimestampRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastTimestampRef.current = null;
    };
  }, [running, campaign, effectiveDuration]);

  const handleTogglePlay = useCallback(() => {
    if (countdown !== null) {
      setCountdown(null);
      return;
    }
    if (running) {
      setRunning(false);
      return;
    }
    if (elapsedRef.current >= effectiveDuration - 0.1) {
      handleReset();
      setCountdown(3);
      return;
    }
    if (elapsedRef.current === 0) {
      setCountdown(3);
    } else {
      setRunning(true);
    }
  }, [countdown, running, effectiveDuration, handleReset]);

  // Keyboard shortcuts: Escape to close, Space to start/pause
  useEffect(() => {
    if (!campaign) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [campaign, onClose, handleTogglePlay]);

  if (!campaign) return null;

  const currentFont = FONT_SIZE_STEPS[fontStepIndex] || FONT_SIZE_STEPS[2];
  const progressPercent = Math.min(100, Math.round((elapsed / effectiveDuration) * 100));

  return (
    <div
      className="fixed inset-0 z-50 bg-[#09090B] text-white flex flex-col select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Mode Teleprompter Studio"
    >
      {/* Top Studio Header */}
      <header className="shrink-0 border-b border-white/10 bg-[#09090B]/90 backdrop-blur-xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <span className="truncate font-semibold text-white">
              {campaign?.target_audience || 'Target Pembeli'}
            </span>
            {campaign?.video_script?.on_screen_text && (
              <>
                <span aria-hidden="true" className="hidden sm:inline">
                  ·
                </span>
                <span className="hidden sm:inline truncate text-neutral-400">
                  Teks layar: "{campaign.video_script.on_screen_text}"
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <div className="font-mono text-sm sm:text-base font-semibold text-white tabular-nums whitespace-nowrap">
            {formatTimer(elapsed)} / {formatTimer(effectiveDuration)} dtk
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Mode Teleprompter"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:text-white bg-white/10 hover:bg-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Tutup</span>
          </button>
        </div>
      </header>

      {/* Thin Progress Indicator */}
      <div className="h-1 w-full bg-white/10 shrink-0">
        <div
          className="h-full bg-rose-500 transition-[width] duration-100"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Main Teleprompter Stage */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {/* Reading Highlight Zone (Fixed Center Eye-Line Guide) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-32 sm:h-40 border-y border-white/15 bg-white/[0.05] z-10 flex items-center justify-between px-2 sm:px-5"
        >
          <span className="w-2.5 h-2.5 border-y-[6px] border-y-transparent border-l-[10px] border-l-rose-500" />
          <span className="w-2.5 h-2.5 border-y-[6px] border-y-transparent border-r-[10px] border-r-rose-500" />
        </div>

        {/* Countdown 3-2-1 Overlay */}
        {countdown !== null && (
          <div className="absolute inset-0 z-20 bg-[#09090B]/90 backdrop-blur-md flex flex-col items-center justify-center gap-3 px-4">
            <span className="text-8xl sm:text-9xl font-display font-bold text-white tabular-nums leading-none">
              {countdown}
            </span>
            <p className="text-sm text-neutral-300">Bersiap tatap kamera...</p>
          </div>
        )}

        {/* Scrollable Script Viewport */}
        <div
          ref={scrollContainerRef}
          className="h-full overflow-y-auto px-5 sm:px-10 scroll-auto"
        >
          <div
            className={`max-w-3xl mx-auto pt-[38vh] pb-[44vh] flex flex-col gap-9 sm:gap-11 transition-transform duration-150 ${
              mirrored ? '-scale-x-100' : ''
            }`}
          >
            {lines.map((line, idx) => {
              const isCtaLine = idx === lines.length - 1;
              return (
                <div key={idx} className="flex flex-col gap-2">
                  <span
                    className={`text-xs font-mono tracking-wide ${
                      isCtaLine ? 'text-amber-400 font-semibold' : 'text-neutral-400'
                    }`}
                  >
                    {isCtaLine
                      ? '05 · CTA · TUNJUK KERANJANG'
                      : LINE_LABELS[idx] || `BARIS ${idx + 1}`}
                  </span>
                  <p
                    className={`${currentFont.className} font-semibold leading-[1.5] tracking-tight break-words ${
                      isCtaLine ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    {line}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Studio Control Bar */}
      <footer className="shrink-0 border-t border-white/10 bg-[#09090B]/90 backdrop-blur-2xl px-3 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          {/* Primary Play / Pause & Reset */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[48px] text-xs sm:text-sm font-semibold text-neutral-950 bg-white hover:bg-neutral-100 active:scale-[0.98] rounded-2xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              {running ? (
                <>
                  <Pause className="w-4 h-4 shrink-0" />
                  <span>Jeda</span>
                </>
              ) : countdown !== null ? (
                <>
                  <Pause className="w-4 h-4 shrink-0" />
                  <span>Batal</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 shrink-0" />
                  <span>{elapsed > 0 && elapsed < effectiveDuration ? 'Lanjut' : 'Mulai'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset ke awal"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[48px] text-xs font-medium text-neutral-100 bg-white/10 backdrop-blur-xl border border-white/15 hover:bg-white/15 active:scale-[0.98] rounded-2xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>

          {/* Speed, Font Size & Mirror Controls */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {/* Speed Selector */}
            <div
              className="inline-flex items-center gap-1 p-1 bg-white/10 backdrop-blur-xl border border-white/15 rounded-2xl min-h-[48px]"
              role="group"
              aria-label="Kecepatan scroll"
            >
              {SPEED_OPTIONS.map((opt) => {
                const active = speed === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      const ratio = effectiveDuration > 0 ? elapsedRef.current / effectiveDuration : 0;
                      const nextDuration = Math.max(8, Math.round(baseDuration / opt));
                      elapsedRef.current = ratio * nextDuration;
                      setElapsed(elapsedRef.current);
                      setSpeed(opt);
                    }}
                    className={`px-2.5 min-h-[38px] text-xs font-mono font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer tabular-nums active:scale-[0.98] ${
                      active
                        ? 'bg-white text-neutral-950 shadow-xs'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    {opt.toFixed(2).replace(/\.00$/, '.0')}x
                  </button>
                );
              })}
            </div>

            {/* Font Size - / + */}
            <div
              className="inline-flex items-center gap-1 p-1 bg-white/10 backdrop-blur-xl border border-white/15 rounded-2xl min-h-[48px]"
              role="group"
              aria-label="Ukuran font"
            >
              <button
                type="button"
                disabled={fontStepIndex === 0}
                onClick={() => setFontStepIndex((i) => Math.max(0, i - 1))}
                aria-label="Perkecil font"
                className="min-w-[38px] min-h-[38px] flex items-center justify-center text-neutral-100 hover:text-white disabled:opacity-35 rounded-xl cursor-pointer active:scale-[0.98]"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 text-xs font-mono text-neutral-100 tabular-nums whitespace-nowrap">
                {currentFont.px}px
              </span>
              <button
                type="button"
                disabled={fontStepIndex === FONT_SIZE_STEPS.length - 1}
                onClick={() =>
                  setFontStepIndex((i) => Math.min(FONT_SIZE_STEPS.length - 1, i + 1))
                }
                aria-label="Perbesar font"
                className="min-w-[38px] min-h-[38px] flex items-center justify-center text-neutral-100 hover:text-white disabled:opacity-35 rounded-xl cursor-pointer active:scale-[0.98]"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Mirror Teks Toggle */}
            <button
              type="button"
              aria-pressed={mirrored}
              onClick={() => setMirrored((m) => !m)}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[48px] text-xs font-semibold rounded-2xl border backdrop-blur-xl transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] ${
                mirrored
                  ? 'bg-amber-400 text-neutral-950 border-amber-300'
                  : 'bg-white/10 text-neutral-100 border-white/15 hover:bg-white/15'
              }`}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5 shrink-0" />
              <span>Mirror Teks</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
