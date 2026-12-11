import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MessageCircle,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import type { SiteContent } from '../types';
import {
  DEFAULT_HERO_IMAGE_URL,
  DEFAULT_SITE_CONTENT,
  sanitizeSafeHttpUrl,
  sanitizeSafeImageSrc,
} from '../data/siteContent';

interface AdminCmsModalProps {
  isOpen: boolean;
  initialContent: SiteContent;
  onClose: () => void;
  onSave: (nextContent: SiteContent) => Promise<{ ok: boolean; message: string }>;
}

export function AdminCmsModal({
  isOpen,
  initialContent,
  onClose,
  onSave,
}: AdminCmsModalProps) {
  const [formData, setFormData] = useState<SiteContent>(initialContent);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData(initialContent);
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

  const updateTrialFeature = (index: number, value: string) => {
    setFormData((prev) => {
      const nextFeatures = [...(prev.pricing.trialFeatures || ['3x Token Generate Penuh', 'Bebas Tagihan & Tanpa Auto-Debet', 'Langsung Pakai Cukup Login Google'])];
      nextFeatures[index] = value;
      return {
        ...prev,
        pricing: { ...prev.pricing, trialFeatures: nextFeatures },
      };
    });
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

    const payload: SiteContent = {
      ...formData,
      hero_image_url: safeHeroImg || DEFAULT_HERO_IMAGE_URL,
      support: {
        whatsappUrl: safeWa,
      },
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

        {/* Scrollable Form Body */}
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

          {/* 3. Pengaturan Harga Paket */}
          <section className="bg-white/85 border border-slate-200/70 rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200/60 pb-2">
              03. Pengaturan Harga Paket
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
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
                  Harga Promo 30 Hari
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
              <div>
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

            <div className="pt-2 border-t border-slate-200/60 mt-1">
              <label className={labelClass}>Poin Fitur Kartu Uji Coba (Rp0)</label>
              <div className="flex flex-col gap-2.5 mt-1">
                {((formData.pricing.trialFeatures && formData.pricing.trialFeatures.length > 0)
                  ? formData.pricing.trialFeatures
                  : ['3x Token Generate Penuh', 'Bebas Tagihan & Tanpa Auto-Debet', 'Langsung Pakai Cukup Login Google']
                ).map((feat, fIdx) => (
                  <input
                    key={fIdx}
                    type="text"
                    required
                    value={feat}
                    onChange={(e) => updateTrialFeature(fIdx, e.target.value)}
                    placeholder={`Poin ${fIdx + 1}`}
                    className={inputClass}
                  />
                ))}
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
        </div>

        {/* Sticky Modal Footer */}
        <div className="px-5 sm:px-6 py-4 bg-white/90 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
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
        </div>
      </form>
    </div>
  );
}
