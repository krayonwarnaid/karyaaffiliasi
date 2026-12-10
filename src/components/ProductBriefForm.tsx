import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ImagePlus,
  Loader2,
  X,
  ClipboardPaste,
} from 'lucide-react';
import type { PersonaOption, PlatformFocus } from '../types';
import { PLATFORM_OPTIONS, PRODUCT_PRESETS } from '../data/presets';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface ProductImageData {
  mimeType: string;
  data: string;
  previewUrl: string;
  name: string;
}

interface ProductBriefFormProps {
  productName: string;
  setProductName: (val: string) => void;
  productDetails: string;
  setProductDetails: (val: string) => void;
  platformFocus: PlatformFocus;
  setPlatformFocus: (val: PlatformFocus) => void;
  availablePersonas: PersonaOption[];
  isAutoTarget: boolean;
  onSelectAutoTarget: () => void;
  selectedPersonaIds: string[];
  onTogglePersona: (id: string) => void;
  customTargetText: string;
  onCustomTargetChange: (val: string) => void;
  productImage: ProductImageData | null;
  onImageSelect: (img: ProductImageData | null) => void;
  onSubmit: (e: React.FormEvent) => void;
  isGenerating: boolean;
}

export function ProductBriefForm({
  productName,
  setProductName,
  productDetails,
  setProductDetails,
  platformFocus,
  setPlatformFocus,
  availablePersonas,
  isAutoTarget,
  onSelectAutoTarget,
  selectedPersonaIds,
  onTogglePersona,
  customTargetText,
  onCustomTargetChange,
  productImage,
  onImageSelect,
  onSubmit,
  isGenerating,
}: ProductBriefFormProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [inputMode, setInputMode] = useState<'photo' | 'manual'>('photo');
  const [imageError, setImageError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [justActivatedChip, setJustActivatedChip] = useState<string | null>(null);

  const triggerChipFeedback = (chipId: string) => {
    setJustActivatedChip(chipId);
    window.setTimeout(() => {
      setJustActivatedChip((prev) => (prev === chipId ? null : prev));
    }, 240);
  };

  const processImageFile = useCallback(
    (file: Blob, fileName = 'foto-produk.png') => {
      setImageError(null);
      const mimeType = file.type || 'image/png';
      if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
        setImageError('Silakan pilih foto produk dari galeri Anda.');
        return;
      }
      if (file.size > 6 * 1024 * 1024) {
        setImageError('Ukuran foto terlalu besar. Coba pilih foto lain yang lebih ringan.');
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const base64 = result.split(',')[1] || '';
        if (base64) {
          onImageSelect({
            mimeType,
            data: base64,
            previewUrl: result,
            name: file instanceof File && file.name ? file.name : fileName,
          });
        }
      };
      reader.readAsDataURL(file);
    },
    [onImageSelect]
  );

  const extractImageFromClipboardData = useCallback(
    (clipboardData: DataTransfer | null): boolean => {
      const items = clipboardData?.items;
      if (!items) return false;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const pastedFile = item.getAsFile();
          if (pastedFile) {
            processImageFile(pastedFile, 'screenshot-produk.png');
            setInputMode('photo');
            return true;
          }
        }
      }
      return false;
    },
    [processImageFile]
  );

  useEffect(() => {
    const handleWindowPaste = (event: ClipboardEvent) => {
      if (extractImageFromClipboardData(event.clipboardData)) {
        event.preventDefault();
      }
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [extractImageFromClipboardData]);

  const handleBoxPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (extractImageFromClipboardData(e.clipboardData)) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handlePasteFromClipboardButton = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setImageError(null);

    if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
      setImageError('Belum ada gambar tersalin, silakan pilih foto lewat tombol Pilih dari Galeri.');
      return;
    }

    try {
      const clipboardItems = await navigator.clipboard.read();
      for (const item of clipboardItems) {
        const imageType = item.types.find((t) => ALLOWED_IMAGE_TYPES.has(t));
        if (imageType) {
          const blob = await item.getType(imageType);
          const ext = imageType.split('/')[1] || 'png';
          processImageFile(blob, `screenshot-produk.${ext}`);
          return;
        }
      }
      setImageError('Belum ada screenshot tersalin, silakan pilih foto lewat tombol Pilih dari Galeri.');
    } catch {
      setImageError('Belum ada screenshot tersalin, silakan pilih foto lewat tombol Pilih dari Galeri.');
    }
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = PRODUCT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setProductName(preset.productName);
    setProductDetails(preset.productDetails);
    setPlatformFocus(preset.platformFocus);
    setInputMode('manual');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImageFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  const handleClearImage = () => {
    setImageError(null);
    onImageSelect(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const hasImage = Boolean(productImage?.data);
  const hasText = productName.trim().length > 0 || productDetails.trim().length > 0;
  const hasTargetSelection =
    isAutoTarget || selectedPersonaIds.length > 0 || customTargetText.trim().length > 0;
  const canSubmit = (hasImage || hasText) && hasTargetSelection && !isGenerating;

  return (
    <form
      onSubmit={onSubmit}
      className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl p-5 sm:p-6 shadow-[0_8px_32px_rgba(15,23,42,0.06)] flex flex-col gap-5"
    >
      {/* Card Header */}
      <div className="pb-3.5 border-b border-slate-200/60">
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">
          Mulai Buat Konten
        </h2>
        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
          Cukup 1 foto produk, langsung jadi skrip jualan yang pas untuk berbagai karakter &amp; usia
          pembeli.
        </p>

        {/* Single Compact Quick Examples Row */}
        <div className="flex flex-wrap items-center gap-1.5 mt-3">
          <span className="text-[11px] font-medium text-slate-500 mr-0.5">
            Coba Contoh Cepat:
          </span>
          {PRODUCT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleApplyPreset(preset.id)}
              className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-white/85 hover:bg-white border border-slate-200/70 active:scale-[0.98] rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* iOS Segmented Control: Foto Produk vs Tulis Manual */}
      <div className="flex flex-col gap-3.5">
        <div
          className="grid grid-cols-2 gap-1 p-1 bg-slate-900/5 rounded-2xl border border-white/70"
          role="tablist"
          aria-label="Cara memasukkan info produk"
        >
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === 'photo'}
            onClick={() => setInputMode('photo')}
            className={`min-h-[44px] px-3 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer active:scale-[0.98] ${
              inputMode === 'photo'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Foto Produk
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === 'manual'}
            onClick={() => setInputMode('manual')}
            className={`min-h-[44px] px-3 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer active:scale-[0.98] ${
              inputMode === 'manual'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tulis Manual
          </button>
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        {inputMode === 'photo' ? (
          <div>
            {productImage ? (
              <div className="relative flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/85 border border-white shadow-xs">
                <img
                  src={productImage.previewUrl}
                  alt="Preview foto produk"
                  className="w-16 h-16 rounded-xl object-cover border border-slate-200/80 shrink-0 bg-white"
                />
                <div className="min-w-0 flex-1 pr-8">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {productImage.name}
                  </p>
                  <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                    Foto siap dibaca otomatis
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-semibold text-slate-700 hover:text-slate-900 underline mt-1.5 cursor-pointer"
                  >
                    Ganti foto
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleClearImage}
                  aria-label="Hapus foto produk"
                  className="absolute top-2.5 right-2.5 w-8 h-8 flex items-center justify-center text-slate-500 hover:text-slate-900 bg-slate-100/80 hover:bg-slate-200/80 rounded-full transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div
                tabIndex={0}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onPaste={handleBoxPaste}
                className={`w-full p-4 rounded-2xl border border-dashed transition-all flex flex-col items-center text-center gap-3 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/15 focus:bg-white/85 ${
                  isDragging
                    ? 'border-slate-900 bg-white/85 ring-2 ring-slate-900/15'
                    : 'border-slate-300/90 bg-white/45 hover:bg-white/65'
                }`}
              >
                <p className="text-xs text-slate-600 leading-relaxed">
                  Unggah screenshot halaman produk dari Shopee, TikTok Shop, atau Tokopedia.
                </p>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 w-full">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="inline-flex items-center justify-center gap-2 px-3.5 min-h-[48px] text-xs font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-2xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                  >
                    <ImagePlus className="w-4 h-4 shrink-0" />
                    <span>Pilih dari Galeri</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePasteFromClipboardButton}
                    className="inline-flex items-center justify-center gap-2 px-3.5 min-h-[48px] text-xs font-semibold text-slate-800 bg-white/90 border border-slate-200/80 hover:bg-white active:scale-[0.98] rounded-2xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                  >
                    <ClipboardPaste className="w-4 h-4 shrink-0 text-amber-700" />
                    <span>Tempel Screenshot</span>
                  </button>
                </div>
              </div>
            )}
            {imageError && (
              <p className="text-xs text-amber-800 font-medium mt-2">{imageError}</p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            <div>
              <label htmlFor="product-name" className="block text-xs font-semibold text-slate-800 mb-1.5">
                Nama Produk
              </label>
              <input
                id="product-name"
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Contoh: Blender Mini Portable 6 Mata Pisau"
                className="w-full px-3.5 py-3 min-h-[48px] text-sm bg-white/80 border border-slate-200/80 rounded-2xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400 transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="product-details"
                className="block text-xs font-semibold text-slate-800 mb-1.5"
              >
                Keunggulan &amp; Harga Promo
              </label>
              <textarea
                id="product-details"
                rows={4}
                value={productDetails}
                onChange={(e) => setProductDetails(e.target.value)}
                placeholder="Tulis manfaat buat pembeli, harga diskon, atau promo gratis ongkir..."
                className="w-full px-3.5 py-3 text-sm bg-white/80 border border-slate-200/80 rounded-2xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400 transition-all resize-y leading-relaxed"
              />
            </div>
          </div>
        )}
      </div>

      {/* Target Platform - iOS Segmented Grid */}
      <div>
        <label className="block text-xs font-semibold text-slate-800 mb-2">
          Target Platform
        </label>
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900/5 rounded-2xl border border-white/70">
          {PLATFORM_OPTIONS.map((platform) => {
            const active = platformFocus === platform;
            return (
              <button
                key={platform}
                type="button"
                onClick={() => setPlatformFocus(platform)}
                className={`px-3 min-h-[42px] text-xs font-semibold rounded-xl text-left transition-all whitespace-nowrap truncate cursor-pointer active:scale-[0.98] ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {platform}
              </button>
            );
          })}
        </div>
      </div>

      {/* Multi-Select Segmen Usia & Karakter Pembeli */}
      <div className="pt-3 border-t border-slate-200/60 flex flex-col gap-3">
        <span className="block text-xs font-semibold text-slate-800">
          Siapa Target Pembelinya? (Bisa pilih lebih dari satu)
        </span>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Pilihan segmen usia dan karakter pembeli">
          {/* Chip Default: Otomatis */}
          <button
            type="button"
            aria-pressed={isAutoTarget}
            onClick={() => {
              triggerChipFeedback('auto');
              onSelectAutoTarget();
            }}
            className={`target-chip-interactive inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-full text-xs font-semibold text-left leading-snug cursor-pointer active:scale-[0.94] hover:-translate-y-0.5 ${
              justActivatedChip === 'auto' ? 'animate-chip-activate' : ''
            } ${
              isAutoTarget
                ? 'bg-[#111827] text-white shadow-[0_4px_14px_rgba(17,24,39,0.18)] border border-[#111827]'
                : 'bg-white/80 hover:bg-white text-slate-700 border border-slate-200/80 hover:border-slate-300'
            }`}
          >
            {isAutoTarget && (
              <Check className="w-3.5 h-3.5 shrink-0 text-amber-300 animate-check-pop" />
            )}
            <span>✨ Otomatis (AI Pilihkan yang Paling Cocok)</span>
          </button>

          {/* Multi-Select Buyer Age & Character Chips */}
          {availablePersonas.map((persona) => {
            const active = !isAutoTarget && selectedPersonaIds.includes(persona.id);
            return (
              <button
                key={persona.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  triggerChipFeedback(persona.id);
                  onTogglePersona(persona.id);
                }}
                className={`target-chip-interactive inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-full text-xs font-semibold text-left leading-snug cursor-pointer active:scale-[0.94] hover:-translate-y-0.5 ${
                  justActivatedChip === persona.id ? 'animate-chip-activate' : ''
                } ${
                  active
                    ? 'bg-[#111827] text-white shadow-[0_4px_14px_rgba(17,24,39,0.18)] border border-[#111827]'
                    : 'bg-white/80 hover:bg-white text-slate-700 border border-slate-200/80 hover:border-slate-300'
                }`}
              >
                {active && (
                  <Check className="w-3.5 h-3.5 shrink-0 text-amber-300 animate-check-pop" />
                )}
                <span>{persona.name}</span>
              </button>
            );
          })}
        </div>

        {/* Mini Input Target Khusus */}
        <input
          type="text"
          value={customTargetText}
          onChange={(e) => onCustomTargetChange(e.target.value)}
          placeholder="Atau tulis target khusus (contoh: Ibu hamil, Pengendara motor, Usia 40+)..."
          aria-label="Target pembeli khusus"
          className={`w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-2xl text-slate-900 placeholder:text-slate-400 transition-[background-color,box-shadow,border-color,transform] duration-300 ease-out focus:outline-none focus:bg-white focus:border-purple-400/80 focus:shadow-[0_0_0_4px_rgba(147,51,234,0.12),0_10px_28px_rgba(15,23,42,0.09)] focus:scale-[1.01] ${
            customTargetText.trim().length > 0
              ? 'bg-white border border-slate-900/35 shadow-xs'
              : 'bg-white/75 border border-slate-200/80'
          }`}
        />
      </div>

      {/* Primary CTA */}
      <button
        type="submit"
        disabled={!canSubmit}
        className="w-full min-h-[48px] px-5 bg-[#111827] hover:bg-slate-800 disabled:bg-slate-200/80 disabled:text-slate-400 text-white text-sm font-semibold rounded-2xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-sm"
      >
        {isGenerating ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span className="truncate">
              {hasImage
                ? 'Sedang membaca foto produk...'
                : 'Sedang meracik skrip jualan...'}
            </span>
          </>
        ) : (
          <span>✨ Buat Skrip Jualan Sekarang</span>
        )}
      </button>
    </form>
  );
}
