import React, { useEffect, useState } from 'react';
import { Check, Crown, KeyRound, Loader2, MessageCircle, Sparkles, X } from 'lucide-react';
import type { AccountStatus, PlanType, SiteContent } from '../types';
import { formatValidUntilShort, normalizeAccountStatus, supabase } from '../lib/supabase';
import {
  DEFAULT_PLAN_15_FEATURES,
  DEFAULT_PLAN_15_SUBTITLE,
  DEFAULT_PLAN_30_FEATURES,
  DEFAULT_PLAN_30_SUBTITLE,
  DEFAULT_SITE_CONTENT,
  sanitizeSafeHttpUrl,
} from '../data/siteContent';
import { inspectEdgeFunctionError } from '../utils/aiScriptPrompt';

interface UpgradeModalProps {
  isOpen: boolean;
  siteContent?: SiteContent;
  initialPlan?: PlanType;
  reasonQuotaExhausted?: boolean;
  onClose: () => void;
  onActivated: (status: AccountStatus | null, message: string) => void;
}

export function UpgradeModal({
  isOpen,
  siteContent = DEFAULT_SITE_CONTENT,
  initialPlan = '30_days',
  reasonQuotaExhausted = false,
  onClose,
  onActivated,
}: UpgradeModalProps) {
  const [activeTab, setActiveTab] = useState<'simulate' | 'redeem'>('simulate');
  const [selectedPlan, setSelectedPlan] = useState<PlanType>(initialPlan);
  const [activationCode, setActivationCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const planOptions: Array<{
    id: PlanType;
    name: string;
    price: string;
    originalPrice?: string;
    badge?: string;
    subtitle?: string;
    highlights: string[];
  }> = [
    {
      id: '15_days',
      name: siteContent.pricing.plan15Name,
      price: siteContent.pricing.plan15Price,
      subtitle:
        siteContent.plan_15_subtitle ||
        siteContent.pricing.plan_15_subtitle ||
        siteContent.pricing.plan15Subtitle ||
        DEFAULT_PLAN_15_SUBTITLE,
      highlights:
        (siteContent.plan_15_features && siteContent.plan_15_features.length > 0
          ? siteContent.plan_15_features
          : siteContent.pricing.plan_15_features && siteContent.pricing.plan_15_features.length > 0
            ? siteContent.pricing.plan_15_features
            : siteContent.pricing.plan15Features) || DEFAULT_PLAN_15_FEATURES,
    },
    {
      id: '30_days',
      name: siteContent.pricing.plan30Name,
      price: siteContent.pricing.plan30Price,
      originalPrice: siteContent.pricing.plan30OriginalPrice || undefined,
      badge: 'Paling Hemat • Best Value',
      subtitle:
        siteContent.plan_30_subtitle ||
        siteContent.pricing.plan_30_subtitle ||
        siteContent.pricing.plan30Subtitle ||
        DEFAULT_PLAN_30_SUBTITLE,
      highlights:
        (siteContent.plan_30_features && siteContent.plan_30_features.length > 0
          ? siteContent.plan_30_features
          : siteContent.pricing.plan_30_features && siteContent.pricing.plan_30_features.length > 0
            ? siteContent.pricing.plan_30_features
            : siteContent.pricing.plan30Features) || DEFAULT_PLAN_30_FEATURES,
    },
  ];
  const safeWhatsappUrl = sanitizeSafeHttpUrl(siteContent.support.whatsappUrl);

  useEffect(() => {
    if (isOpen) {
      setSelectedPlan(initialPlan);
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen, initialPlan]);

  if (!isOpen) return null;

  const currentPlanInfo = planOptions.find((p) => p.id === selectedPlan) || planOptions[1];

  const handleSimulatePayment = async () => {
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.functions.invoke('activate-subscription', {
        body: { mode: 'simulate', plan_type: selectedPlan },
      });

      if (error) {
        const parsedErr = await inspectEdgeFunctionError(error, data);
        throw new Error(
          parsedErr.serverErrorMessage || 'Gagal mengaktifkan paket simulasi. Silakan coba lagi.'
        );
      }

      const raw = data as Record<string, unknown> | null;
      const nextStatus = normalizeAccountStatus(raw?.account_status ?? raw);
      const validText = nextStatus?.valid_until
        ? ` hingga ${formatValidUntilShort(nextStatus.valid_until)}`
        : '';
      const msg = `Selamat! ${currentPlanInfo.name} sudah aktif${validText}. Selamat berkarya!`;
      setSuccessMsg(msg);
      onActivated(nextStatus, msg);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : 'Gagal memproses aktivasi paket. Silakan coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRedeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = activationCode.trim();
    if (!code) {
      setErrorMsg('Masukkan kode aktivasi terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.functions.invoke('activate-subscription', {
        body: { mode: 'redeem', activation_code: code },
      });

      if (error) {
        const parsedErr = await inspectEdgeFunctionError(error, data);
        throw new Error(
          parsedErr.serverErrorMessage ||
            'Kode aktivasi tidak valid atau sudah pernah digunakan.'
        );
      }

      const raw = data as Record<string, unknown> | null;
      const nextStatus = normalizeAccountStatus(raw?.account_status ?? raw);
      const validText = nextStatus?.valid_until
        ? ` hingga ${formatValidUntilShort(nextStatus.valid_until)}`
        : '';
      const msg = `Selamat! Kode aktivasi berhasil digunakan dan paket aktif${validText}.`;
      setSuccessMsg(msg);
      setActivationCode('');
      onActivated(nextStatus, msg);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : 'Kode aktivasi tidak ditemukan atau sudah kedaluwarsa.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-md flex items-center justify-center p-4"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg bg-white/90 backdrop-blur-2xl border border-white rounded-3xl p-5 sm:p-7 shadow-[0_20px_60px_rgba(15,23,42,0.2)] max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-amber-900 bg-amber-100/90 border border-amber-200/80">
            <Crown className="w-3.5 h-3.5 text-amber-700" />
            <span>
              {reasonQuotaExhausted
                ? 'Kuota Uji Coba Gratis Sudah Habis'
                : 'Upgrade Akses Penuh'}
            </span>
          </span>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Tutup jendela upgrade"
            className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h2
          id="upgrade-modal-title"
          className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-4"
        >
          {reasonQuotaExhausted
            ? 'Lanjutkan Ngonten Tanpa Batas Kuota'
            : 'Pilih Paket Langganan KaryaAfiliasi'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
          {reasonQuotaExhausted
            ? '3x jatah uji coba gratismu sudah terpakai. Aktifkan paket penuh atau masukkan kode aktivasi untuk lanjut membuat skrip.'
            : 'Nikmati akses penuh pembuatan skrip jualan multi-karakter, Teleprompter Studio, dan unduh Excel setiap hari.'}
        </p>

        {successMsg ? (
          <div className="mt-5 p-5 rounded-2xl bg-emerald-50/90 border border-emerald-200 text-center flex flex-col items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
              <Sparkles className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-emerald-950">{successMsg}</p>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[48px] px-5 bg-[#111827] hover:bg-slate-800 text-white text-sm font-semibold rounded-2xl active:scale-[0.98] transition-all cursor-pointer mt-1"
            >
              Lanjut Buat Skrip Sekarang →
            </button>
          </div>
        ) : (
          <>
            {/* 2 Small iOS Segmented Tabs */}
            <div
              className="grid grid-cols-2 gap-1 p-1 bg-slate-900/5 rounded-2xl border border-white/80 mt-5"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'simulate'}
                onClick={() => {
                  setActiveTab('simulate');
                  setErrorMsg(null);
                }}
                className={`min-h-[42px] px-3 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap truncate ${
                  activeTab === 'simulate'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Simulasi Bayar Instan
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'redeem'}
                onClick={() => {
                  setActiveTab('redeem');
                  setErrorMsg(null);
                }}
                className={`min-h-[42px] px-3 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap truncate ${
                  activeTab === 'redeem'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Punya Kode Aktivasi?
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
                {errorMsg}
              </div>
            )}

            {activeTab === 'simulate' ? (
              <div className="mt-4 flex flex-col gap-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {planOptions.map((plan) => {
                    const isSelected = selectedPlan === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlan(plan.id)}
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer active:scale-[0.98] ${
                          isSelected
                            ? 'bg-white border-slate-900 ring-2 ring-slate-900/15 shadow-sm'
                            : 'bg-white/60 border-slate-200/80 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-slate-900">{plan.name}</span>
                          {plan.badge && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 whitespace-nowrap">
                              Best Value
                            </span>
                          )}
                        </div>
                        <div className="flex items-baseline gap-2 mt-1.5 tabular-nums">
                          <span className="text-lg font-bold text-slate-900">{plan.price}</span>
                          {plan.originalPrice && (
                            <span className="text-xs text-slate-400 line-through">
                              {plan.originalPrice}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Plan Summary */}
                <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 pb-2 border-b border-slate-200/60">
                    <span>Ringkasan: {currentPlanInfo.name}</span>
                    <span className="tabular-nums">{currentPlanInfo.price}</span>
                  </div>
                  {currentPlanInfo.subtitle && (
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed break-words italic">
                      "{currentPlanInfo.subtitle}"
                    </p>
                  )}
                  <ul className="mt-2.5 flex flex-col gap-2">
                    {currentPlanInfo.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-slate-700 leading-snug break-words">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="leading-snug break-words">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    localStorage.setItem('pending_package_name', currentPlanInfo.name);
                    localStorage.setItem('pending_package_days', selectedPlan === '15_days' ? '15' : '30');
                    
                    const defaultWinme15 = 'https://winme.id/bayaronline/pl/INV-20261211-237785';
                    const defaultWinme30 = 'https://winme.id/bayaronline/pl/INV-20261211-237786';
                    const link15 = siteContent.winme_link_15 || siteContent.pricing?.winme_link_15 || defaultWinme15;
                    const link30 = siteContent.winme_link_30 || siteContent.pricing?.winme_link_30 || defaultWinme30;
                    const targetUrl = selectedPlan === '15_days' ? link15 : link30;

                    window.location.href = targetUrl;
                  }}
                  className="w-full min-h-[52px] px-5 bg-gradient-to-r from-rose-600 via-pink-600 to-purple-700 hover:from-rose-500 hover:via-pink-500 hover:to-purple-600 text-white text-sm font-bold rounded-2xl active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-rose-500/30 hover:shadow-xl hover:shadow-rose-500/40 whitespace-nowrap"
                >
                  <span>Lanjut Bayar Sekarang (QRIS / E-Wallet) →</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleRedeemCode} className="mt-4 flex flex-col gap-3.5">
                <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70">
                  <label
                    htmlFor="activation-code-input"
                    className="block text-xs font-semibold text-slate-800 mb-2"
                  >
                    Masukkan Kode Aktivasi / Voucher
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="activation-code-input"
                      type="text"
                      value={activationCode}
                      onChange={(e) => setActivationCode(e.target.value.toUpperCase())}
                      placeholder="Contoh: KARYA30HARI"
                      className="w-full pl-10 pr-4 py-3 min-h-[48px] text-sm font-mono uppercase bg-white border border-slate-200 rounded-2xl text-slate-900 placeholder:text-slate-400 placeholder:normal-case placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !activationCode.trim()}
                  className="w-full min-h-[50px] px-5 bg-[#111827] hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold rounded-2xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-sm"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>Memeriksa Kode...</span>
                    </>
                  ) : (
                    <span>Aktifkan Kode</span>
                  )}
                </button>
              </form>
            )}

            {safeWhatsappUrl && (
              <div className="mt-4 pt-3 border-t border-slate-200/60 text-center">
                <a
                  href={safeWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Butuh bantuan pembayaran atau aktivasi? Hubungi Admin via WhatsApp</span>
                </a>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
