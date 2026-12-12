import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  HelpCircle,
  Loader2,
  MessageCircle,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type { SiteContent, SiteContentFaqItem } from '../types';
import {
  ADMIN_EMAIL,
  DEFAULT_FAQS,
  DEFAULT_HERO_IMAGE_URL,
  DEFAULT_PLAN_15_FEATURES,
  DEFAULT_PLAN_15_SUBTITLE,
  DEFAULT_PLAN_30_FEATURES,
  DEFAULT_PLAN_30_SUBTITLE,
  DEFAULT_SITE_CONTENT,
  DEFAULT_TRIAL_FEATURES,
  DEFAULT_TRIAL_SUBTITLE,
  DEFAULT_WINME_LINK_15,
  DEFAULT_WINME_LINK_30,
  normalizeSiteContent,
  sanitizeSafeHttpUrl,
  sanitizeSafeImageSrc,
} from '../data/siteContent';
import { supabase } from '../lib/supabase';
import { AdminAnalyticsTab } from './AdminAnalyticsTab';

interface AdminCmsModalProps {
  isOpen: boolean;
  initialContent: SiteContent;
  userEmail?: string | null;
  onClose: () => void;
  onSave: (nextContent: SiteContent) => Promise<{ ok: boolean; message: string }>;
}

export function AdminCmsModal({
  isOpen,
  initialContent,
  userEmail = null,
  onClose,
  onSave,
}: AdminCmsModalProps) {
  const canViewAnalytics = (userEmail || '').trim().toLowerCase() === ADMIN_EMAIL;
  const [formData, setFormData] = useState<SiteContent>(() => normalizeSiteContent(initialContent));
  const [adminModalTab, setAdminModalTab] = useState<'cms' | 'activate' | 'analytics'>('cms');
  const [targetEmail, setTargetEmail] = useState('');
  const [isActivatingUser, setIsActivatingUser] = useState(false);
  const [activateMsg, setActivateMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleAdminActivateUser = async (planType: '15_days' | '30_days') => {
    const email = targetEmail.trim();
    if (!email || !email.includes('@')) {
      setActivateMsg({ ok: false, text: 'Masukkan alamat email pelanggan yang valid terlebih dahulu.' });
      return;
    }

    setIsActivatingUser(true);
    setActivateMsg(null);
    try {
      const { data, error } = await supabase.functions.invoke('activate-subscription', {
        body: { mode: 'admin_activate', email, plan_type: planType },
      });

      if (error) {
        throw new Error(error.message || 'Gagal mengaktivasi paket untuk pelanggan ini.');
      }

      const planName = planType === '15_days' ? 'Paket 15 Hari (SITARGET)' : 'Paket 30 Hari (SIAKTIF)';
      setActivateMsg({
        ok: true,
        text: `Sukses! ${planName} berhasil diaktifkan untuk ${email}.`,
      });
      setTargetEmail('');
    } catch (err) {
      setActivateMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Gagal memproses aktivasi.',
      });
    } finally {
      setIsActivatingUser(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setFormData(normalizeSiteContent(initialContent));
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen, initialContent]);

  if (!isOpen) return null;

  const updateHero = (field: keyof SiteContent['hero'], value: string) => {
    setFormData((prev) => ({
      ...prev,
      hero: { ...prev.hero, [field]: value },
    }));
  };

  const updateFeatureHeader = (field: 'sectionTitle' | 'sectionSubtitle', value: string) => {
    setFormData((prev) => ({
      ...prev,
      features: { ...prev.features, [field]: value },
    }));
  };

  const updateFeatureItem = (index: 0 | 1 | 2 | 3, field: 'title' | 'description', value: string) => {
    setFormData((prev) => {
      const nextItems = [...prev.features.items] as SiteContent['features']['items'];
      nextItems[index] = { ...nextItems[index], [field]: value };
      return {
        ...prev,
        features: { ...prev.features, items: nextItems },
      };
    });
  };

  const updatePricing = (field: keyof SiteContent['pricing'], value: string) => {
    setFormData((prev) => ({
      ...prev,
      pricing: { ...prev.pricing, [field]: value },
    }));
  };

  const updatePricingSubtitle = (
    key: 'trial_subtitle' | 'plan_15_subtitle' | 'plan_30_subtitle',
    value: string
  ) => {
    const camelKey =
      key === 'trial_subtitle'
        ? 'trialSubtitle'
        : key === 'plan_15_subtitle'
        ? 'plan15Subtitle'
        : 'plan30Subtitle';
    setFormData((prev) => ({
      ...prev,
      [key]: value,
      pricing: {
        ...prev.pricing,
        [key]: value,
        [camelKey]: value,
      },
    }));
  };

  const getFeatureList = (
    key: 'trial_features' | 'plan_15_features' | 'plan_30_features'
  ): string[] => {
    if (key === 'trial_features') {
      const list =
        formData.trial_features ||
        formData.pricing.trial_features ||
        formData.pricing.trialFeatures;
      return list && list.length > 0 ? list : DEFAULT_TRIAL_FEATURES;
    }
    if (key === 'plan_15_features') {
      const list =
        formData.plan_15_features ||
        formData.pricing.plan_15_features ||
        formData.pricing.plan15Features;
      return list && list.length > 0 ? list : DEFAULT_PLAN_15_FEATURES;
    }
    const list =
      formData.plan_30_features ||
      formData.pricing.plan_30_features ||
      formData.pricing.plan30Features;
    return list && list.length > 0 ? list : DEFAULT_PLAN_30_FEATURES;
  };

  const updateFeatureArrayItem = (
    key: 'trial_features' | 'plan_15_features' | 'plan_30_features',
    index: number,
    value: string
  ) => {
    const currentList = [...getFeatureList(key)];
    currentList[index] = value;
    const camelKey =
      key === 'trial_features'
        ? 'trialFeatures'
        : key === 'plan_15_features'
        ? 'plan15Features'
        : 'plan30Features';
    setFormData((prev) => ({
      ...prev,
      [key]: currentList,
      pricing: {
        ...prev.pricing,
        [key]: currentList,
        [camelKey]: currentList,
      },
    }));
  };

  const addFeatureArrayItem = (
    key: 'trial_features' | 'plan_15_features' | 'plan_30_features'
  ) => {
    const currentList = [...getFeatureList(key), ''];
    const camelKey =
      key === 'trial_features'
        ? 'trialFeatures'
        : key === 'plan_15_features'
        ? 'plan15Features'
        : 'plan30Features';
    setFormData((prev) => ({
      ...prev,
      [key]: currentList,
      pricing: {
        ...prev.pricing,
        [key]: currentList,
        [camelKey]: currentList,
      },
    }));
  };

  const removeFeatureArrayItem = (
    key: 'trial_features' | 'plan_15_features' | 'plan_30_features',
    index: number
  ) => {
    const currentList = [...getFeatureList(key)];
    if (currentList.length <= 1) return;
    currentList.splice(index, 1);
    const camelKey =
      key === 'trial_features'
        ? 'trialFeatures'
        : key === 'plan_15_features'
        ? 'plan15Features'
        : 'plan30Features';
    setFormData((prev) => ({
      ...prev,
      [key]: currentList,
      pricing: {
        ...prev.pricing,
        [key]: currentList,
        [camelKey]: currentList,
      },
    }));
  };

  const getFaqList = (): SiteContentFaqItem[] => {
    return formData.faqs && formData.faqs.length > 0 ? formData.faqs : DEFAULT_FAQS;
  };

  const updateFaqItem = (index: number, field: 'question' | 'answer', value: string) => {
    const list = [...getFaqList()];
    list[index] = { ...list[index], [field]: value };
    setFormData((prev) => ({
      ...prev,
      faqs: list,
    }));
  };

  const addFaqItem = () => {
    const list = [...getFaqList()];
    list.push({
      question: '',
      answer: '',
    });
    setFormData((prev) => ({
      ...prev,
      faqs: list,
    }));
  };

  const removeFaqItem = (index: number) => {
    const list = getFaqList().filter((_, i) => i !== index);
    setFormData((prev) => ({
      ...prev,
      faqs: list.length > 0 ? list : DEFAULT_FAQS,
    }));
  };

  const handleResetDefaults = () => {
    setFormData(DEFAULT_SITE_CONTENT);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const rawWa = formData.support.whatsappUrl.trim();
    const safeWa = rawWa ? sanitizeSafeHttpUrl(rawWa) : '';
    if (rawWa && !safeWa) {
      setErrorMsg('Link WhatsApp harus berupa alamat URL yang valid (contoh: https://wa.me/6281234567890).');
      return;
    }

    const rawHeroImg = (formData.hero_image_url || '').trim();
    const safeHeroImg = rawHeroImg
      ? sanitizeSafeImageSrc(rawHeroImg, DEFAULT_HERO_IMAGE_URL)
      : DEFAULT_HERO_IMAGE_URL;
    if (rawHeroImg && !safeHeroImg) {
      setErrorMsg('URL Gambar Maskot harus berupa path lokal (/...) atau URL http/https yang valid.');
      return;
    }

    const trialSub =
      formData.pricing.trial_subtitle ||
      formData.pricing.trialSubtitle ||
      formData.trial_subtitle ||
      DEFAULT_TRIAL_SUBTITLE;
    const plan15Sub =
      formData.pricing.plan_15_subtitle ||
      formData.pricing.plan15Subtitle ||
      formData.plan_15_subtitle ||
      DEFAULT_PLAN_15_SUBTITLE;
    const plan30Sub =
      formData.pricing.plan_30_subtitle ||
      formData.pricing.plan30Subtitle ||
      formData.plan_30_subtitle ||
      DEFAULT_PLAN_30_SUBTITLE;

    const winme15 =
      sanitizeSafeHttpUrl(
        formData.winme_link_15 ||
          formData.pricing?.winme_link_15 ||
          DEFAULT_WINME_LINK_15
      ) || DEFAULT_WINME_LINK_15;
    const winme30 =
      sanitizeSafeHttpUrl(
        formData.winme_link_30 ||
          formData.pricing?.winme_link_30 ||
          DEFAULT_WINME_LINK_30
      ) || DEFAULT_WINME_LINK_30;

    const cleanTrial = getFeatureList('trial_features').filter((x) => x.trim().length > 0);
    const cleanPlan15 = getFeatureList('plan_15_features').filter((x) => x.trim().length > 0);
    const cleanPlan30 = getFeatureList('plan_30_features').filter((x) => x.trim().length > 0);
    const cleanFaqs = getFaqList().filter(
      (f) => f.question.trim().length > 0 && f.answer.trim().length > 0
    );

    const payload: SiteContent = {
      ...formData,
      hero_image_url: safeHeroImg || DEFAULT_HERO_IMAGE_URL,
      winme_link_15: winme15,
      winme_link_30: winme30,
      pricing: {
        ...formData.pricing,
        trial_subtitle: trialSub,
        trialSubtitle: trialSub,
        trial_features: cleanTrial.length > 0 ? cleanTrial : DEFAULT_TRIAL_FEATURES,
        trialFeatures: cleanTrial.length > 0 ? cleanTrial : DEFAULT_TRIAL_FEATURES,
        plan_15_subtitle: plan15Sub,
        plan15Subtitle: plan15Sub,
        plan_15_features: cleanPlan15.length > 0 ? cleanPlan15 : DEFAULT_PLAN_15_FEATURES,
        plan15Features: cleanPlan15.length > 0 ? cleanPlan15 : DEFAULT_PLAN_15_FEATURES,
        plan_30_subtitle: plan30Sub,
        plan30Subtitle: plan30Sub,
        plan_30_features: cleanPlan30.length > 0 ? cleanPlan30 : DEFAULT_PLAN_30_FEATURES,
        plan30Features: cleanPlan30.length > 0 ? cleanPlan30 : DEFAULT_PLAN_30_FEATURES,
        winme_link_15: winme15,
        winme_link_30: winme30,
      },
      trial_subtitle: trialSub,
      trial_features: cleanTrial.length > 0 ? cleanTrial : DEFAULT_TRIAL_FEATURES,
      plan_15_subtitle: plan15Sub,
      plan_15_features: cleanPlan15.length > 0 ? cleanPlan15 : DEFAULT_PLAN_15_FEATURES,
      plan_30_subtitle: plan30Sub,
      plan_30_features: cleanPlan30.length > 0 ? cleanPlan30 : DEFAULT_PLAN_30_FEATURES,
      support: {
        whatsappUrl: safeWa,
      },
      faqs: cleanFaqs.length > 0 ? cleanFaqs : DEFAULT_FAQS,
    };

    setIsSaving(true);
    try {
      const outcome = await onSave(payload);
      if (outcome.ok) {
        setFormData(payload);
        setSuccessMsg(outcome.message);
      } else {
        setErrorMsg(outcome.message);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm bg-white/95 border border-slate-200/90 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400 transition-all';
  const labelClass = 'block text-xs font-semibold text-slate-700 mb-1.5';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-cms-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-2xl bg-[#F8FAFC]/95 backdrop-blur-2xl border border-white rounded-t-3xl sm:rounded-3xl shadow-[0_24px_64px_rgba(15,23,42,0.25)] max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Sticky Modal Header */}
        <div className="px-5 sm:px-6 py-4 bg-white/80 border-b border-slate-200/70 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              id="admin-cms-title"
              className="font-display text-base sm:text-lg font-bold text-slate-900 tracking-tight"
            >
              Admin CMS Editor
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ubah teks halaman utama, keunggulan, harga paket, dan kontak admin secara langsung.
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Tutup editor konten"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Tabs: CMS vs Aktivasi User vs Analitik */}
        <div
          className="px-4 sm:px-6 pt-3 pb-2 bg-white/80 border-b border-slate-200/60 flex items-center gap-1.5 sm:gap-2 overflow-x-auto shrink-0"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={adminModalTab === 'cms'}
            onClick={() => setAdminModalTab('cms')}
            className={`px-3 sm:px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
              adminModalTab === 'cms'
                ? 'bg-purple-50 text-purple-900 border-purple-200 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-100/70'
            }`}
          >
            Edit Konten CMS
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={adminModalTab === 'activate'}
            onClick={() => setAdminModalTab('activate')}
            className={`px-3 sm:px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
              adminModalTab === 'activate'
                ? 'bg-amber-50 text-amber-950 border-amber-200 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-100/70'
            }`}
          >
            Aktivasi User
          </button>
          {canViewAnalytics && (
            <button
              type="button"
              role="tab"
              aria-selected={adminModalTab === 'analytics'}
              onClick={() => setAdminModalTab('analytics')}
              className={`px-3 sm:px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer border whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                adminModalTab === 'analytics'
                  ? 'bg-sky-50 text-sky-950 border-sky-200 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-100/70'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 shrink-0" />
              <span>Analitik</span>
            </button>
          )}
        </div>

        {adminModalTab === 'analytics' && canViewAnalytics ? (
          <AdminAnalyticsTab
            siteContent={formData}
            onQuickActivate={(email) => {
              setTargetEmail(email);
              setActivateMsg(null);
              setAdminModalTab('activate');
            }}
          />
        ) : adminModalTab === 'activate' ? (
          <div className="p-5 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-5 bg-[#F8FAFC]">
            <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                  Panel Aktivasi Masa Aktif Pelanggan
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  Masukkan email akun pelanggan yang telah melakukan pembayaran Winme untuk mengaktifkan akses Pro secara instan.
                </p>
              </div>

              {activateMsg && (
                <div
                  role="status"
                  className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-medium flex items-center gap-2.5 ${
                    activateMsg.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  {activateMsg.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                  )}
                  <span>{activateMsg.text}</span>
                </div>
              )}

              <div>
                <label htmlFor="admin-target-email" className={labelClass}>
                  Email Pelanggan Terdaftar
                </label>
                <input
                  id="admin-target-email"
                  type="email"
                  value={targetEmail}
                  onChange={(e) => setTargetEmail(e.target.value)}
                  placeholder="kreator@gmail.com"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={isActivatingUser || !targetEmail.trim()}
                  onClick={() => handleAdminActivateUser('15_days')}
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-purple-700 hover:bg-purple-600 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-md shadow-purple-700/20 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {isActivatingUser ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Plus className="w-4 h-4 shrink-0" />
                  )}
                  <span>+ Aktifkan 15 Hari (SITARGET)</span>
                </button>

                <button
                  type="button"
                  disabled={isActivatingUser || !targetEmail.trim()}
                  onClick={() => handleAdminActivateUser('30_days')}
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-md shadow-amber-600/20 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {isActivatingUser ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Plus className="w-4 h-4 shrink-0" />
                  )}
                  <span>+ Aktifkan 30 Hari (SIAKTIF)</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-5">
            {successMsg && (
              <div
                role="status"
                className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-medium flex items-center gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm font-medium flex items-center gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

          {/* 1. Hero Section */}
          <section className="bg-white/85 border border-slate-200/70 rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200/60 pb-2">
              01. Hero Section
            </h3>
            <div>
              <label htmlFor="cms-hero-badge" className={labelClass}>
                Badge Atas Hero
              </label>
              <input
                id="cms-hero-badge"
                type="text"
                required
                value={formData.hero.badge}
                onChange={(e) => updateHero('badge', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="cms-hero-title" className={labelClass}>
                Judul Utama
              </label>
              <textarea
                id="cms-hero-title"
                rows={2}
                required
                value={formData.hero.title}
                onChange={(e) => updateHero('title', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="cms-hero-subtitle" className={labelClass}>
                Sub-judul Hero
              </label>
              <textarea
                id="cms-hero-subtitle"
                rows={3}
                required
                value={formData.hero.subtitle}
                onChange={(e) => updateHero('subtitle', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="cms-hero-cta" className={labelClass}>
                Teks Tombol CTA Utama
              </label>
              <input
                id="cms-hero-cta"
                type="text"
                required
                value={formData.hero.ctaLabel}
                onChange={(e) => updateHero('ctaLabel', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="cms-hero-image-url" className={labelClass}>
                URL Gambar Maskot Hero (Opsional)
              </label>
              <input
                id="cms-hero-image-url"
                type="text"
                value={formData.hero_image_url ?? DEFAULT_HERO_IMAGE_URL}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    hero_image_url: e.target.value,
                  }))
                }
                placeholder="/hero-mascot.png atau https://..."
                className={inputClass}
              />
            </div>
          </section>

          {/* 2. Bagian Keunggulan */}
          <section className="bg-white/85 border border-slate-200/70 rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200/60 pb-2">
              02. Bagian Keunggulan (4 Kartu)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="cms-feat-sec-title" className={labelClass}>
                  Judul Section
                </label>
                <input
                  id="cms-feat-sec-title"
                  type="text"
                  required
                  value={formData.features.sectionTitle}
                  onChange={(e) => updateFeatureHeader('sectionTitle', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-feat-sec-sub" className={labelClass}>
                  Sub-judul Section
                </label>
                <input
                  id="cms-feat-sec-sub"
                  type="text"
                  required
                  value={formData.features.sectionSubtitle}
                  onChange={(e) => updateFeatureHeader('sectionSubtitle', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              {([0, 1, 2, 3] as const).map((idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/70 flex flex-col gap-2.5"
                >
                  <span className="font-mono text-xs font-bold text-amber-700 tabular-nums">
                    Poin 0{idx + 1}.
                  </span>
                  <div>
                    <label htmlFor={`cms-feat-title-${idx}`} className={labelClass}>
                      Judul Poin 0{idx + 1}
                    </label>
                    <input
                      id={`cms-feat-title-${idx}`}
                      type="text"
                      required
                      value={formData.features.items[idx].title}
                      onChange={(e) => updateFeatureItem(idx, 'title', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor={`cms-feat-desc-${idx}`} className={labelClass}>
                      Deskripsi Poin 0{idx + 1}
                    </label>
                    <textarea
                      id={`cms-feat-desc-${idx}`}
                      rows={3}
                      required
                      value={formData.features.items[idx].description}
                      onChange={(e) => updateFeatureItem(idx, 'description', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 03. Pengaturan Harga Paket */}
          <section className="bg-white/85 border border-slate-200/70 rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200/60 pb-2">
              03. Pengaturan Harga Paket &amp; Winme Payment
            </h3>

            {/* Konfigurasi Link Winme Payment */}
            <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 flex flex-col gap-3.5">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Konfigurasi Link Winme Payment
              </span>
              <div>
                <label htmlFor="cms-winme-15" className={labelClass}>
                  URL Winme Paket 15 Hari (SITARGET)
                </label>
                <input
                  id="cms-winme-15"
                  type="url"
                  required
                  value={formData.winme_link_15 ?? formData.pricing?.winme_link_15 ?? DEFAULT_WINME_LINK_15}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData((prev) => ({
                      ...prev,
                      winme_link_15: val,
                      pricing: { ...prev.pricing, winme_link_15: val },
                    }));
                  }}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-winme-30" className={labelClass}>
                  URL Winme Paket 30 Hari (SIAKTIF)
                </label>
                <input
                  id="cms-winme-30"
                  type="url"
                  required
                  value={formData.winme_link_30 ?? formData.pricing?.winme_link_30 ?? DEFAULT_WINME_LINK_30}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData((prev) => ({
                      ...prev,
                      winme_link_30: val,
                      pricing: { ...prev.pricing, winme_link_30: val },
                    }));
                  }}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Input Harga & Nama Paket 15 Hari & 30 Hari */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80">
              <div className="col-span-1 sm:col-span-2 flex items-center justify-between pb-1 border-b border-slate-200/60">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Nama &amp; Harga Paket
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-800">
                  15 Hari &amp; 30 Hari
                </span>
              </div>
              <div>
                <label htmlFor="cms-plan15-name" className={labelClass}>
                  Nama Paket 15 Hari
                </label>
                <input
                  id="cms-plan15-name"
                  type="text"
                  required
                  value={formData.pricing.plan15Name}
                  onChange={(e) => updatePricing('plan15Name', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-plan15-price" className={labelClass}>
                  Harga Paket 15 Hari
                </label>
                <input
                  id="cms-plan15-price"
                  type="text"
                  required
                  value={formData.pricing.plan15Price}
                  onChange={(e) => updatePricing('plan15Price', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="cms-plan30-name" className={labelClass}>
                  Nama Paket 30 Hari
                </label>
                <input
                  id="cms-plan30-name"
                  type="text"
                  required
                  value={formData.pricing.plan30Name}
                  onChange={(e) => updatePricing('plan30Name', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-plan30-price" className={labelClass}>
                  Harga Paket 30 Hari (Promo)
                </label>
                <input
                  id="cms-plan30-price"
                  type="text"
                  required
                  value={formData.pricing.plan30Price}
                  onChange={(e) => updatePricing('plan30Price', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="col-span-1 sm:col-span-2">
                <label htmlFor="cms-plan30-orig" className={labelClass}>
                  Harga Coret 30 Hari
                </label>
                <input
                  id="cms-plan30-orig"
                  type="text"
                  value={formData.pricing.plan30OriginalPrice}
                  onChange={(e) => updatePricing('plan30OriginalPrice', e.target.value)}
                  placeholder="Contoh: Rp99.000"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Bagian Poin Fitur Kartu Uji Coba (Rp0) */}
            <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 flex flex-col gap-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Poin Fitur Kartu Uji Coba (Rp0)
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                  Rp0
                </span>
              </div>

              <div>
                <label htmlFor="cms-trial-subtitle" className={labelClass}>
                  Sub-judul Paket Uji Coba
                </label>
                <input
                  id="cms-trial-subtitle"
                  type="text"
                  required
                  value={
                    formData.trial_subtitle ??
                    formData.pricing.trial_subtitle ??
                    formData.pricing.trialSubtitle ??
                    DEFAULT_TRIAL_SUBTITLE
                  }
                  onChange={(e) => updatePricingSubtitle('trial_subtitle', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Poin Fitur Kartu Uji Coba (Rp0)</label>
                <div className="flex flex-col gap-2 mt-1">
                  {getFeatureList('trial_features').map((feat, fIdx) => (
                    <div key={fIdx} className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        value={feat}
                        onChange={(e) =>
                          updateFeatureArrayItem('trial_features', fIdx, e.target.value)
                        }
                        placeholder={`Poin ${fIdx + 1}`}
                        className={inputClass}
                      />
                      <button
                        type="button"
                        title="Hapus baris poin ini"
                        disabled={getFeatureList('trial_features').length <= 1}
                        onClick={() => removeFeatureArrayItem('trial_features', fIdx)}
                        className="w-9 h-9 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 transition-colors shrink-0 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => addFeatureArrayItem('trial_features')}
                  className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200/60 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Tambah Poin USP Uji Coba</span>
                </button>
              </div>
            </div>

            {/* Sub-blok A: Pengaturan Detail Paket 15 Hari (SITARGET) */}
            <div className="p-4 rounded-2xl bg-slate-50/90 border border-purple-200/80 flex flex-col gap-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Sub-blok A: Pengaturan Detail Paket 15 Hari (SITARGET)
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-800">
                  15 Hari
                </span>
              </div>

              <div>
                <label htmlFor="cms-plan15-subtitle" className={labelClass}>
                  Sub-judul Paket 15 Hari
                </label>
                <input
                  id="cms-plan15-subtitle"
                  type="text"
                  required
                  value={
                    formData.plan_15_subtitle ??
                    formData.pricing.plan_15_subtitle ??
                    formData.pricing.plan15Subtitle ??
                    DEFAULT_PLAN_15_SUBTITLE
                  }
                  onChange={(e) => updatePricingSubtitle('plan_15_subtitle', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Poin USP Paket 15 Hari (SITARGET)</label>
                <div className="flex flex-col gap-2 mt-1">
                  {getFeatureList('plan_15_features').map((feat, fIdx) => (
                    <div key={fIdx} className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        value={feat}
                        onChange={(e) =>
                          updateFeatureArrayItem('plan_15_features', fIdx, e.target.value)
                        }
                        placeholder={`Poin ${fIdx + 1}`}
                        className={inputClass}
                      />
                      <button
                        type="button"
                        title="Hapus baris poin ini"
                        disabled={getFeatureList('plan_15_features').length <= 1}
                        onClick={() => removeFeatureArrayItem('plan_15_features', fIdx)}
                        className="w-9 h-9 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 transition-colors shrink-0 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => addFeatureArrayItem('plan_15_features')}
                  className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200/60 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Tambah Poin 15 Hari</span>
                </button>
              </div>
            </div>

            {/* Sub-blok B: Pengaturan Detail Paket 30 Hari (SIAKTIF) */}
            <div className="p-4 rounded-2xl bg-slate-50/90 border border-amber-300/80 shadow-[0_4px_20px_rgba(245,158,11,0.06)] flex flex-col gap-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Sub-blok B: Pengaturan Detail Paket 30 Hari (SIAKTIF)
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-900">
                  Best Value
                </span>
              </div>

              <div>
                <label htmlFor="cms-plan30-subtitle" className={labelClass}>
                  Sub-judul Paket 30 Hari
                </label>
                <input
                  id="cms-plan30-subtitle"
                  type="text"
                  required
                  value={
                    formData.plan_30_subtitle ??
                    formData.pricing.plan_30_subtitle ??
                    formData.pricing.plan30Subtitle ??
                    DEFAULT_PLAN_30_SUBTITLE
                  }
                  onChange={(e) => updatePricingSubtitle('plan_30_subtitle', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Poin USP Paket 30 Hari (SIAKTIF)</label>
                <div className="flex flex-col gap-2 mt-1">
                  {getFeatureList('plan_30_features').map((feat, fIdx) => (
                    <div key={fIdx} className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        value={feat}
                        onChange={(e) =>
                          updateFeatureArrayItem('plan_30_features', fIdx, e.target.value)
                        }
                        placeholder={`Poin ${fIdx + 1}`}
                        className={inputClass}
                      />
                      <button
                        type="button"
                        title="Hapus baris poin ini"
                        disabled={getFeatureList('plan_30_features').length <= 1}
                        onClick={() => removeFeatureArrayItem('plan_30_features', fIdx)}
                        className="w-9 h-9 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 transition-colors shrink-0 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => addFeatureArrayItem('plan_30_features')}
                  className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200/60 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Tambah Poin 30 Hari</span>
                </button>
              </div>
            </div>
          </section>

          {/* 04. Tentang Aplikasi */}
          <section className="bg-white/85 border border-slate-200/70 rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200/60 pb-2">
              04. Deskripsi Tentang Aplikasi
            </h3>
            <div>
              <label htmlFor="cms-about-desc" className={labelClass}>
                Deskripsi Pop-up Tentang Aplikasi
              </label>
              <textarea
                id="cms-about-desc"
                rows={3}
                required
                value={formData.about_description || ''}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    about_description: e.target.value,
                  }))
                }
                className={inputClass}
              />
            </div>
          </section>

          {/* 5. Link WhatsApp Bantuan / Admin */}
          <section className="bg-white/85 border border-slate-200/70 rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200/60 pb-2 flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>05. Link WhatsApp Bantuan / Admin</span>
            </h3>
            <div>
              <label htmlFor="cms-wa-url" className={labelClass}>
                URL WhatsApp (Contoh: https://wa.me/6281234567890)
              </label>
              <input
                id="cms-wa-url"
                type="url"
                value={formData.support.whatsappUrl}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    support: { whatsappUrl: e.target.value },
                  }))
                }
                placeholder="https://wa.me/628..."
                className={inputClass}
              />
            </div>
          </section>

          {/* 06. Pertanyaan yang Sering Ditanyakan (FAQ) */}
          <section className="bg-white/85 border border-slate-200/70 rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-purple-600" />
                <span>06. Pertanyaan yang Sering Ditanyakan (FAQ)</span>
              </h3>
              <button
                type="button"
                onClick={addFaqItem}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200/60 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah FAQ</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Daftar pertanyaan dan jawaban empati untuk mengatasi keraguan kreator afiliasi pemula di Landing Page.
            </p>

            <div className="flex flex-col gap-3.5">
              {getFaqList().map((faq, fIdx) => (
                <div
                  key={fIdx}
                  className="p-3.5 sm:p-4 rounded-xl bg-slate-50/90 border border-slate-200/80 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-purple-700 tabular-nums">
                      FAQ #{fIdx + 1}
                    </span>
                    <button
                      type="button"
                      title="Hapus FAQ ini"
                      disabled={getFaqList().length <= 1}
                      onClick={() => removeFaqItem(fIdx)}
                      className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 transition-colors shrink-0 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div>
                    <label htmlFor={`cms-faq-q-${fIdx}`} className={labelClass}>
                      Pertanyaan #{fIdx + 1}
                    </label>
                    <input
                      id={`cms-faq-q-${fIdx}`}
                      type="text"
                      required
                      value={faq.question}
                      onChange={(e) => updateFaqItem(fIdx, 'question', e.target.value)}
                      placeholder="Tulis pertanyaan..."
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor={`cms-faq-a-${fIdx}`} className={labelClass}>
                      Jawaban #{fIdx + 1}
                    </label>
                    <textarea
                      id={`cms-faq-a-${fIdx}`}
                      rows={3}
                      required
                      value={faq.answer}
                      onChange={(e) => updateFaqItem(fIdx, 'answer', e.target.value)}
                      placeholder="Tulis jawaban hangat & empatik..."
                      className={inputClass}
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addFaqItem}
              className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200/60 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Tambah Pertanyaan FAQ Baru</span>
            </button>
          </section>
        </div>
        )}

        {/* Sticky Modal Footer */}
        <div className="px-5 sm:px-6 py-3.5 sm:py-4 bg-white/90 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          {adminModalTab === 'cms' ? (
            <>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 rounded-2xl transition-colors cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Isi Bawaan</span>
              </button>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={onClose}
                  className="px-4 min-h-[44px] text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-2xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-xs sm:text-sm font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-2xl transition-all cursor-pointer shadow-sm disabled:opacity-60"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 shrink-0" />
                      <span>Simpan &amp; Publikasikan</span>
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="ml-auto px-5 min-h-[42px] text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-2xl transition-colors cursor-pointer"
            >
              Tutup Panel Admin
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
