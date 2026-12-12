import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  HelpCircle,
  Menu,
  Package,
  X,
} from 'lucide-react';
import type { PlanType, SiteContent } from '../types';
import {
  DEFAULT_FAQS,
  DEFAULT_HERO_IMAGE_URL,
  DEFAULT_PLAN_15_FEATURES,
  DEFAULT_PLAN_15_SUBTITLE,
  DEFAULT_PLAN_30_FEATURES,
  DEFAULT_PLAN_30_SUBTITLE,
  DEFAULT_TRIAL_FEATURES,
  DEFAULT_TRIAL_SUBTITLE,
  sanitizeSafeHttpUrl,
  sanitizeSafeImageSrc,
} from '../data/siteContent';
import blenderImg from '../assets/images/demo_blender_mini_1796941965275.jpg';
import serumImg from '../assets/images/demo_serum_wajah_1796941965010.jpg';
import lampuImg from '../assets/images/demo_lampu_belajar_1796941966527.jpg';
import { ScrollReveal } from './ScrollReveal';

interface LandingPageProps {
  siteContent: SiteContent;
  isAdmin?: boolean;
  onOpenWorkspace: () => void;
  onSelectPlan: (plan: PlanType) => void;
  onTrackDemoClick?: (productId: string, productLabel: string) => void;
}

interface MiniDemoItem {
  id: string;
  label: string;
  imageSrc: string;
  imageAlt: string;
  productTitle: string;
  targetBuyer: string;
  hook: string;
  script20s: string;
  caption: string;
}

const MINI_DEMO_ITEMS: MiniDemoItem[] = [
  {
    id: 'blender',
    label: 'Blender Mini',
    imageSrc: blenderImg,
    imageAlt: 'Foto produk Blender Mini Portable',
    productTitle: 'Blender Juicer Portable 6 Mata Pisau',
    targetBuyer: 'Mahasiswa & Anak Kos (Hemat & Praktis)',
    hook: '"Anak kos sering skip sarapan karena males nyuci blender gede? Ini penyelamat hidup sih!"',
    script20s:
      'Gue dulu beli jus di luar terus tiap pagi, boncos banget. Sejak punya blender mini ini, tinggal cemplung buah sama es batu, tekan sekali langsung halus. Abis minum? Tinggal isi air sama sabun, nyalain 5 detik langsung bersih! Lagi promo tujuh puluhan ribu doang plus gratis ongkir, buruan cek keranjang sebelum kehabisan.',
    caption:
      'Sarapan sehat di kosan nggak pake ribet, tinggal pencet langsung jadi! Lagi diskon hampir setengah harga hari ini 👇✨ #anakkoas #blenderportable #racuntiktok #fypindonesia',
  },
  {
    id: 'serum',
    label: 'Serum Wajah',
    imageSrc: serumImg,
    imageAlt: 'Foto produk Serum Wajah Skincare',
    productTitle: 'Serum Niacinamide 10% + Zinc BPOM',
    targetBuyer: 'Gen Z & Remaja (Santai & FOMO)',
    hook: '"Bekas jerawat merah nggak ilang-ilang padahal udah gonta-ganti skincare? Coba stop scroll dulu!"',
    script20s:
      'Jujur awalnya gue ragu, tapi pas cobain serum ini dua minggu, minyak di hidung langsung kalem dan bekas jerawat pelan-pelan memudar. Teksturnya ringan banget kayak air, nggak lengket sama sekali buat kulit berminyak. Mumpung lagi bundling beli satu gratis ukuran travel empat puluhan ribu, langsung checkout keranjang kuning sekarang!',
    caption:
      'Auto mulus sebelum gajian habis! Tekstur ringan, aman buat kulit sensitif & udah BPOM. Cek promo bundlingnya di keranjang ya 💖 #skincaremurah #serumjerawat #racunshopee #glowingskin',
  },
  {
    id: 'lampu',
    label: 'Lampu Belajar',
    imageSrc: lampuImg,
    imageAlt: 'Foto produk Lampu Meja LED Minimalis',
    productTitle: 'Lampu Meja LED Clip-On 3 Mode Warna',
    targetBuyer: 'Pekerja Kantoran & Pelajar (Efisien & Anti-Ribet)',
    hook: '"Mata sering perih pas lembur malam gara-gara lampu kamar terlalu silau atau redup?"',
    script20s:
      'Sekarang aku selalu jepit lampu LED ini di meja kerja atau pinggiran kasur. Cahayanya lembut dan punya tiga pilihan warna, tinggal sentuh langsung berubah sesuai suasana. Baterainya tahan sampai delapan jam tanpa colok listrik, jadi mati lampu pun tetap aman. Harganya cuma enam puluhan ribu, langsung amankan di etalase!',
    caption:
      'Solusi meja kerja rapi & mata nggak gampang lelah pas lembur malam ✨ Bisa dijepit di mana aja tanpa kabel ribet. Klik keranjang sekarang! #lampubelajar #setupmeja #wfh #barangunik',
  },
];

const FEATURE_META = [
  {
    number: '01.',
    cardBg:
      'bg-gradient-to-br from-blue-500/15 via-cyan-400/20 to-sky-500/25 border border-cyan-200/60',
    numberClass: 'text-blue-600 font-bold',
  },
  {
    number: '02.',
    cardBg:
      'bg-gradient-to-br from-indigo-500/15 via-purple-500/20 to-fuchsia-500/25 border border-purple-200/60',
    numberClass: 'text-purple-600 font-bold',
  },
  {
    number: '03.',
    cardBg:
      'bg-gradient-to-br from-rose-500/15 via-pink-500/20 to-amber-400/25 border border-rose-200/60',
    numberClass: 'text-rose-600 font-bold',
  },
  {
    number: '04.',
    cardBg:
      'bg-gradient-to-br from-emerald-500/15 via-teal-400/20 to-cyan-500/25 border border-teal-200/60',
    numberClass: 'text-teal-600 font-bold',
  },
] as const;

interface PricingPlan {
  id: string;
  name: string;
  price: string;
  originalPrice?: string;
  badge?: string;
  subtitle: string;
  features: string[];
  ctaLabel: string;
  highlighted?: boolean;
}


function splitHeroTitleParts(title: string): { lead: string | null; main: string } {
  const trimmed = title.trim();
  const jadiMarker = ', Jadi ';
  const jadiIdx = trimmed.indexOf(jadiMarker);
  if (jadiIdx !== -1) {
    return {
      lead: trimmed.slice(0, jadiIdx + jadiMarker.length - 1),
      main: trimmed.slice(jadiIdx + jadiMarker.length),
    };
  }
  const newlineIdx = trimmed.indexOf('\n');
  if (newlineIdx !== -1) {
    return {
      lead: trimmed.slice(0, newlineIdx).trim(),
      main: trimmed.slice(newlineIdx + 1).trim(),
    };
  }
  return { lead: null, main: trimmed };
}

export function LandingPage({
  siteContent,
  isAdmin = false,
  onOpenWorkspace,
  onSelectPlan,
  onTrackDemoClick,
}: LandingPageProps) {
  const [selectedDemoId, setSelectedDemoId] = useState<string | null>(null);
  const [revealStep, setRevealStep] = useState<number>(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [heroMascotBroken, setHeroMascotBroken] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [mascotMounted, setMascotMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);

  const heroImageUrl =
    sanitizeSafeImageSrc(siteContent.hero_image_url, DEFAULT_HERO_IMAGE_URL) ||
    DEFAULT_HERO_IMAGE_URL;
  const heroTitleParts = splitHeroTitleParts(siteContent.hero.title);

  useEffect(() => {
    setHeroMascotBroken(false);
  }, [heroImageUrl]);

  useEffect(() => {
    const t = setTimeout(() => setMascotMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  const pricingPlans: PricingPlan[] = [
    {
      id: 'trial',
      name: 'Uji Coba',
      price: 'Rp0',
      subtitle:
        siteContent.trial_subtitle ||
        siteContent.pricing.trial_subtitle ||
        siteContent.pricing.trialSubtitle ||
        DEFAULT_TRIAL_SUBTITLE,
      features:
        (siteContent.trial_features && siteContent.trial_features.length > 0
          ? siteContent.trial_features
          : siteContent.pricing.trial_features && siteContent.pricing.trial_features.length > 0
            ? siteContent.pricing.trial_features
            : siteContent.pricing.trialFeatures) || DEFAULT_TRIAL_FEATURES,
      ctaLabel: 'Mulai Uji Coba Gratis',
    },
    {
      id: '15-days',
      name: siteContent.pricing.plan15Name,
      price: siteContent.pricing.plan15Price,
      subtitle:
        siteContent.plan_15_subtitle ||
        siteContent.pricing.plan_15_subtitle ||
        siteContent.pricing.plan15Subtitle ||
        DEFAULT_PLAN_15_SUBTITLE,
      features:
        (siteContent.plan_15_features && siteContent.plan_15_features.length > 0
          ? siteContent.plan_15_features
          : siteContent.pricing.plan_15_features && siteContent.pricing.plan_15_features.length > 0
            ? siteContent.pricing.plan_15_features
            : siteContent.pricing.plan15Features) || DEFAULT_PLAN_15_FEATURES,
      ctaLabel: `Pilih ${siteContent.pricing.plan15Name}`,
    },
    {
      id: '30-days',
      name: siteContent.pricing.plan30Name,
      price: siteContent.pricing.plan30Price,
      originalPrice: siteContent.pricing.plan30OriginalPrice || undefined,
      badge: 'Paling Hemat • Best Value',
      subtitle:
        siteContent.plan_30_subtitle ||
        siteContent.pricing.plan_30_subtitle ||
        siteContent.pricing.plan30Subtitle ||
        DEFAULT_PLAN_30_SUBTITLE,
      features:
        (siteContent.plan_30_features && siteContent.plan_30_features.length > 0
          ? siteContent.plan_30_features
          : siteContent.pricing.plan_30_features && siteContent.pricing.plan_30_features.length > 0
            ? siteContent.pricing.plan_30_features
            : siteContent.pricing.plan30Features) || DEFAULT_PLAN_30_FEATURES,
      ctaLabel: `Pilih ${siteContent.pricing.plan30Name}`,
      highlighted: true,
    },
  ];

  const rawWaAdmin =
    (siteContent as SiteContent & { whatsapp_admin?: string }).whatsapp_admin ||
    siteContent.support?.whatsappUrl;
  const helpWhatsappUrl = sanitizeSafeHttpUrl(rawWaAdmin) || 'https://wa.me/6281234567890';

  const activeDemo = selectedDemoId
    ? MINI_DEMO_ITEMS.find((item) => item.id === selectedDemoId) ?? null
    : null;

  const handleSelectDemoProduct = (id: string) => {
    setSelectedDemoId(id);
    setRevealStep(1);
    setCopiedKey(null);
    const chosen = MINI_DEMO_ITEMS.find((item) => item.id === id);
    onTrackDemoClick?.(id, chosen?.label || id);
  };

  const handleCopyDemo = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleChoosePlan = (plan: PricingPlan) => {
    if (plan.id === 'trial') {
      onOpenWorkspace();
      return;
    }
    onSelectPlan(plan.id === '15-days' ? '15_days' : '30_days');
  };

  return (
    <div className="relative min-h-screen flex flex-col studio-mesh-bg text-slate-900 overflow-x-clip">
      {/* Subtle Ambient Light Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-36 -left-24 w-[420px] h-[420px] rounded-full bg-amber-100/40 blur-3xl" />
        <div className="absolute top-1/4 -right-28 w-[460px] h-[460px] rounded-full bg-slate-200/50 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-[380px] h-[380px] rounded-full bg-stone-200/45 blur-3xl" />
      </div>

      {/* Top Navigation Header (Top Bar Contract: 3 zones) */}
      <header className="sticky top-0 z-30 bg-white/75 backdrop-blur-2xl border-b border-white/80 shadow-[0_1px_16px_rgba(15,23,42,0.04)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="md:hidden w-9 h-9 rounded-full bg-white/85 border border-slate-200/80 text-slate-700 hover:bg-slate-100 flex items-center justify-center shadow-sm transition-colors shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <a
              href="#beranda"
              className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap"
            >
              KaryaAfiliasi
            </a>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#demo"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Lihat Demo
            </a>
            <a
              href="#keunggulan"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Keunggulan
            </a>
            <a
              href="#harga"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Harga
            </a>
            <button
              type="button"
              onClick={() => setIsAboutModalOpen(true)}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 bg-transparent border-none cursor-pointer text-sm font-medium text-slate-600"
            >
              Tentang Aplikasi
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="inline-flex items-center justify-center px-4 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              Buka Aplikasi
            </button>
            <a
              href={helpWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Bantuan WhatsApp Admin"
              aria-label="Bantuan WhatsApp Admin"
              className="w-9 h-9 rounded-full bg-white/85 border border-slate-200/80 text-slate-700 hover:bg-slate-100 flex items-center justify-center shadow-sm transition-colors shrink-0"
            >
              <HelpCircle className="w-4 h-4" />
            </a>
          </div>
        </div>
      </header>

      {/* Mobile Slide-over Drawer */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 md:hidden bg-slate-900/20 backdrop-blur-xs flex justify-start"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-72 max-w-[80vw] h-full bg-white/95 backdrop-blur-xl border-r border-slate-200 p-6 flex flex-col justify-between shadow-2xl animate-in slide-in-from-left duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-slate-200/85">
                <span className="font-display text-base font-bold text-slate-900 tracking-tight">
                  KaryaAfiliasi
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="flex flex-col gap-4 mt-6 text-sm font-semibold text-slate-700">
                <a
                  href="#demo"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  Lihat Demo
                </a>
                <a
                  href="#keunggulan"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  Keunggulan
                </a>
                <a
                  href="#harga"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  Harga
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsAboutModalOpen(true);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer bg-transparent border-none text-sm font-semibold text-slate-700"
                >
                  Tentang Aplikasi
                </button>
              </nav>
            </div>

            <div className="pt-4 border-t border-slate-200/85 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenWorkspace();
                }}
                className="w-full inline-flex items-center justify-center px-4 py-3 text-sm font-bold text-white bg-[#111827] hover:bg-slate-800 rounded-2xl shadow-sm cursor-pointer"
              >
                Buka Aplikasi Sekarang
              </button>
              <p className="text-[11px] text-slate-400 text-center">
                © {new Date().getFullYear()} KaryaAfiliasi
              </p>
            </div>
          </div>
        </div>
      )}

      <main className="relative z-10 flex-1">
        {/* 1. Hero Section */}
        <ScrollReveal direction="up" delay={0}>
          <section
            id="beranda"
            className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-10 sm:pt-14 sm:pb-16 text-left"
          >
            {/* Baris 1: Label Eyebrow / Badge Atas (Rata Kiri) */}
            <p className="relative z-10 text-left text-xs sm:text-sm font-medium text-amber-800/90 leading-snug">
              {siteContent.hero.badge}
            </p>

            {/* Baris 2: Blok Judul Kiri (z-10) + Maskot Penyihir AI di Kanan (z-0) */}
            <div className="relative flex items-center mt-3 overflow-visible">
              <div className="relative z-10 w-[58%] sm:w-[62%] lg:w-[64%] pr-2 text-left">
                <h1 className="font-display text-left">
                  {heroTitleParts.lead && (
                    <span className="block text-lg sm:text-2xl lg:text-3xl font-bold text-slate-800 leading-snug mb-1.5">
                      {heroTitleParts.lead}
                    </span>
                  )}
                  <span className="block text-2xl sm:text-4xl lg:text-5xl font-black leading-[1.12] tracking-tight bg-gradient-to-r from-purple-900 via-purple-700 to-indigo-800 bg-clip-text text-transparent">
                    {heroTitleParts.main}
                  </span>
                </h1>
              </div>

              <div
                className={`absolute -right-5 sm:-right-2 lg:right-4 top-1/2 -translate-y-1/2 z-0 pointer-events-none transition-all duration-700 ease-out ${
                  mascotMounted ? 'opacity-95 translate-x-0 scale-100' : 'opacity-0 translate-x-6 scale-95'
                }`}
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-4 bg-purple-300/25 blur-3xl rounded-full pointer-events-none"
                />
                <img
                  key={heroImageUrl}
                  src={heroMascotBroken ? DEFAULT_HERO_IMAGE_URL : heroImageUrl}
                  alt="Ilustrasi maskot astronot penyihir KaryaAfiliasi"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (!heroMascotBroken) {
                      setHeroMascotBroken(true);
                    }
                  }}
                  className="relative w-44 h-44 sm:w-64 sm:h-64 lg:w-96 lg:h-96 object-contain drop-shadow-2xl animate-mascot-float select-none"
                />
              </div>
            </div>

            {/* Baris 3 & 4: Sub-judul & Tombol CTA Utama */}
            <p className="text-left text-sm sm:text-base text-slate-600 mt-5 sm:mt-6 max-w-2xl leading-relaxed relative z-10">
              {siteContent.hero.subtitle}
            </p>

            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-start gap-3 relative z-10">
              <button
                type="button"
                onClick={onOpenWorkspace}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 min-h-[52px] text-sm sm:text-base font-bold text-white bg-gradient-to-r from-rose-600 via-pink-600 to-purple-700 hover:from-rose-500 hover:via-pink-500 hover:to-purple-600 shadow-lg shadow-rose-500/30 hover:shadow-xl hover:shadow-rose-500/40 active:scale-[0.99] transition-all duration-200 rounded-2xl cursor-pointer whitespace-nowrap"
              >
                <span>{siteContent.hero.ctaLabel}</span>
              </button>
            </div>
          </section>
        </ScrollReveal>

        {/* 2. Interactive Progressive Disclosure Demo (Trust Builder) */}
        <ScrollReveal direction="up" delay={0}>
          <section id="demo" className="max-w-4xl mx-auto px-4 sm:px-6 pb-14 sm:pb-20">
            <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl p-5 sm:p-8 shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
              <div className="text-center pb-5 border-b border-slate-200/60">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  Coba Lihat Hasilnya Sekarang (Tanpa Login)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-xl mx-auto leading-relaxed">
                  Ketuk salah satu foto produk di bawah untuk melihat berapa kali lipat waktu anda bisa kami bantu ringkas dan efektif agar lebih fokus dengan target omset komisi yang lebih besar lagi.
                </p>
              </div>

              {/* 3 Product Photo Cards (Full Color, Vibrant Scale-Up & Focus States) */}
              <div
                className="grid grid-cols-3 gap-3 sm:gap-4 mt-6 py-2"
                role="group"
                aria-label="Pilih foto produk contoh"
              >
                {MINI_DEMO_ITEMS.map((item, demoIdx) => {
                  const isSelected = selectedDemoId === item.id;
                  const hasSelection = selectedDemoId !== null;
                  const isBroken = Boolean(brokenImages[item.id]);

                  const visualStateClass = !hasSelection
                    ? 'opacity-100 scale-100 hover:scale-[1.03] active:scale-95 border border-slate-200/60 bg-white/90 hover:border-slate-300 shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : isSelected
                      ? 'scale-105 -translate-y-1 bg-white border border-purple-400/50 shadow-[0_12px_28px_-6px_rgba(126,34,206,0.18)] z-10 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                      : 'scale-[0.97] opacity-75 hover:opacity-100 hover:scale-100 border border-slate-200/60 bg-white/75 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

                  return (
                    <ScrollReveal key={item.id} direction="up" delay={demoIdx * 100}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleSelectDemoProduct(item.id)}
                        className={`w-full group relative flex flex-col overflow-hidden rounded-2xl backdrop-blur-md transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 ${visualStateClass}`}
                      >
                        <div className="aspect-square w-full overflow-hidden bg-slate-100">
                          {!isBroken ? (
                            <img
                              src={item.imageSrc}
                              alt={item.imageAlt}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                              }
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-slate-100 to-stone-200 flex items-center justify-center text-slate-500">
                              <Package className="w-7 h-7" />
                            </div>
                          )}
                        </div>
                        <div className="px-1 py-2 sm:py-2.5 text-center border-t border-slate-200/50 w-full">
                          <span
                            className={`block text-[11px] sm:text-xs font-semibold tracking-tight truncate px-1.5 transition-colors duration-300 ${
                              isSelected ? 'text-slate-900' : 'text-slate-500'
                            }`}
                          >
                            {item.label}
                          </span>
                        </div>
                      </button>
                    </ScrollReveal>
                  );
                })}
              </div>

              {/* Progressive Disclosure Steps (Revealed Only After Selecting a Product) */}
              {activeDemo && revealStep >= 1 && (
                <div className="mt-6 pt-5 border-t border-slate-200/60 flex flex-col gap-4">
                  <div className="text-center animate-demo-reveal">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      {activeDemo.productTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Target Pembeli: <span className="font-semibold text-slate-800">{activeDemo.targetBuyer}</span>
                    </p>
                  </div>

                  {revealStep === 1 && (
                    <div className="flex justify-center pt-1 animate-demo-reveal">
                      <button
                        type="button"
                        onClick={() => setRevealStep(2)}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[48px] text-sm font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-2xl transition-all cursor-pointer shadow-sm whitespace-nowrap"
                      >
                        <span>✨ Tampilkan Hook</span>
                      </button>
                    </div>
                  )}

                  {revealStep >= 2 && (
                    <div className="flex flex-col gap-4 animate-demo-reveal">
                      <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/75 shadow-xs">
                        <span className="block text-[11px] font-semibold text-amber-900 mb-1">
                          Hook Pembuka (3 Detik Pertama)
                        </span>
                        <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                          {activeDemo.hook}
                        </p>
                      </div>

                      {revealStep === 2 && (
                        <div className="flex justify-center animate-demo-reveal">
                          <button
                            type="button"
                            onClick={() => setRevealStep(3)}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[48px] text-sm font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-2xl transition-all cursor-pointer shadow-sm whitespace-nowrap"
                          >
                            <span>🎬 Tampilkan Skrip Video Siap Baca</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {revealStep >= 3 && (
                    <div className="flex flex-col gap-4 animate-demo-reveal">
                      <div className="p-4 rounded-2xl bg-white/85 border border-white shadow-xs">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] font-semibold text-slate-500">
                            Skrip Video Siap Baca (~20 Detik)
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyDemo('script', activeDemo.script20s)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 shadow-sm active:scale-95 ${
                              copiedKey === 'script'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-white'
                            }`}
                          >
                            {copiedKey === 'script' ? (
                              <>
                                <Check className="w-3.5 h-3.5 shrink-0 text-white" />
                                <span>Tersalin!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 shrink-0" />
                                <span>Salin Skrip</span>
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-sm text-slate-800 leading-relaxed">
                          {activeDemo.script20s}
                        </p>
                      </div>

                      {revealStep === 3 && (
                        <div className="flex justify-center animate-demo-reveal">
                          <button
                            type="button"
                            onClick={() => setRevealStep(4)}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[48px] text-sm font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-2xl transition-all cursor-pointer shadow-sm whitespace-nowrap"
                          >
                            <span>📝 Tampilkan Caption Siap Salin</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {revealStep >= 4 && (
                    <div className="flex flex-col gap-4 animate-demo-reveal">
                      <div className="p-4 rounded-2xl bg-white/80 border border-white/95 shadow-xs">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] font-semibold text-slate-500">
                            Caption &amp; Hashtag Siap Salin
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyDemo('caption', activeDemo.caption)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 shadow-sm active:scale-95 ${
                              copiedKey === 'caption'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-white'
                            }`}
                          >
                            {copiedKey === 'caption' ? (
                              <>
                                <Check className="w-3.5 h-3.5 shrink-0 text-white" />
                                <span>Tersalin!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 shrink-0" />
                                <span>Salin Caption</span>
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {activeDemo.caption}
                        </p>
                      </div>

                      <div className="pt-1 flex justify-center">
                        <button
                          type="button"
                          onClick={onOpenWorkspace}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 min-h-[48px] text-sm font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-2xl transition-all cursor-pointer shadow-sm whitespace-nowrap"
                        >
                          <span>Coba Pakai Foto Produkmu Sendiri →</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </ScrollReveal>

        {/* 3. Keunggulan Utama (Bento Grid 4 Kartu: 2x2 di HP, 4 Kolom di Desktop) */}
        <section id="keunggulan" className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 sm:pb-20">
          <ScrollReveal direction="up" delay={0}>
            <div className="text-center max-w-2xl mx-auto mb-8">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
                {siteContent.features.sectionTitle}
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {siteContent.features.sectionSubtitle}
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {FEATURE_META.map((meta, idx) => {
              const featureItem = siteContent.features.items[idx];
              const slideDir = idx % 2 === 0 ? 'left' : 'right';
              return (
                <ScrollReveal key={meta.number} direction={slideDir} delay={idx * 90}>
                  <article
                    className={`h-full group backdrop-blur-md rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1 active:scale-[0.98] flex flex-col gap-2.5 sm:gap-3.5 ${meta.cardBg}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-mono text-xs sm:text-sm tabular-nums tracking-wider ${meta.numberClass}`}>
                        {meta.number}
                      </span>
                    </div>
                    <h3 className="text-slate-900 font-bold text-sm sm:text-base leading-snug tracking-tight">
                      {featureItem?.title}
                    </h3>
                    <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
                      {featureItem?.description}
                    </p>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* 4. Daftar Harga Paket (3 Kartu Kaca dengan Price Anchoring) */}
        <section id="harga" className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 sm:pb-20">
          <ScrollReveal direction="up" delay={0}>
            <div className="text-center max-w-2xl mx-auto mb-8">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Pilih Paket Sesuai Ritme Ngontenmu
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Mulai gratis dulu untuk rasakan hasilnya, lalu pilih paket akses penuh kapan saja.
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-stretch">
            {pricingPlans.map((plan, planIdx) => (
              <ScrollReveal
                key={plan.id}
                direction="up"
                delay={planIdx === 0 ? 0 : planIdx === 1 ? 100 : 200}
                className="h-full flex"
              >
                <article
                  className={`w-full rounded-3xl p-6 flex flex-col justify-between gap-6 transition-all ${
                    plan.highlighted
                      ? 'bg-white/90 backdrop-blur-2xl border-2 border-amber-300/90 shadow-[0_12px_40px_rgba(180,83,9,0.10)]'
                      : 'bg-white/70 backdrop-blur-2xl border border-white/80 shadow-[0_8px_32px_rgba(15,23,42,0.06)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 min-h-[26px] mb-2">
                      <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                      {plan.badge && (
                        <span className="px-2.5 py-1 text-[11px] font-semibold text-amber-900 bg-amber-100/90 border border-amber-200 rounded-full whitespace-nowrap">
                          {plan.badge}
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-2.5 mt-2 tabular-nums">
                      <span className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                        {plan.price}
                      </span>
                      {plan.originalPrice && (
                        <span className="text-sm font-medium text-slate-400 line-through">
                          {plan.originalPrice}
                        </span>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed break-words">
                      {plan.subtitle}
                    </p>

                    <ul className="mt-5 pt-5 border-t border-slate-200/60 flex flex-col gap-2.5">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-800 leading-snug break-words">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span className="leading-snug break-words">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleChoosePlan(plan)}
                    className={`w-full min-h-[48px] px-4 rounded-2xl text-sm font-semibold active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                      plan.highlighted
                        ? 'bg-[#111827] hover:bg-slate-800 text-white shadow-sm'
                        : 'bg-white/90 hover:bg-white text-slate-900 border border-slate-200/80 shadow-xs'
                    }`}
                  >
                    <span>{plan.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </article>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* 5. FAQ Accordion (4 Pertanyaan Umum) */}
        <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
          <ScrollReveal direction="up" delay={0}>
            <div className="text-center mb-8">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Pertanyaan yang Sering Ditanyakan
              </h2>
            </div>
          </ScrollReveal>

          <div className="flex flex-col gap-3">
            {(siteContent.faqs && siteContent.faqs.length > 0 ? siteContent.faqs : DEFAULT_FAQS).map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <ScrollReveal key={`${faq.question}-${idx}`} direction="up" delay={idx * 60}>
                  <div
                    className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-2xl overflow-hidden shadow-[0_8px_32px_rgba(15,23,42,0.05)]"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full px-5 py-4 min-h-[56px] flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/50 transition-colors"
                    >
                      <span className="text-sm sm:text-base font-semibold text-slate-900 leading-snug">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-slate-900' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-200/50">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer
        className={`relative z-10 border-t border-white/80 bg-white/55 backdrop-blur-xl ${
          isAdmin ? 'pb-20' : ''
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span className="font-display font-bold text-sm text-slate-900">KaryaAfiliasi</span>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <a href="#demo" className="hover:text-slate-900 transition-colors">
              Lihat Demo
            </a>
            <a href="#keunggulan" className="hover:text-slate-900 transition-colors">
              Keunggulan
            </a>
            <a href="#harga" className="hover:text-slate-900 transition-colors">
              Harga
            </a>
            <button
              type="button"
              onClick={() => setIsAboutModalOpen(true)}
              className="hover:text-slate-900 transition-colors bg-transparent border-none cursor-pointer text-xs text-slate-500"
            >
              Tentang Aplikasi
            </button>
          </div>
          <span>© {new Date().getFullYear()} KaryaAfiliasi. Asisten Konten Kreator Lokal.</span>
        </div>
      </footer>

      {/* Tentang Aplikasi Modal (Luxury iOS Frosted Glass) */}
      {isAboutModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setIsAboutModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white/95 backdrop-blur-xl border border-white/80 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-6 pb-4 bg-gradient-to-r from-purple-900 via-purple-800 to-indigo-900 text-white relative flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
                  <img
                    src={heroImageUrl}
                    alt="Maskot"
                    className="w-10 h-10 object-contain drop-shadow"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div>
                  <h3 id="about-modal-title" className="font-display text-lg font-bold tracking-tight">
                    Tentang KaryaAfiliasi
                  </h3>
                  <p className="text-xs text-purple-200 mt-0.5">
                    Asisten Konten AI Khusus Affiliator Indonesia
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAboutModalOpen(false)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white/90 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 flex flex-col gap-5 text-sm text-slate-700 leading-relaxed max-h-[72vh] overflow-y-auto">
              <p className="text-slate-800 font-medium">
                {siteContent.about_description ||
                  'KaryaAfiliasi dibangun untuk membantu kreator TikTok Shop, Shopee Video, IG Reels, dan YouTube Shorts mengubah 1 screenshot produk menjadi paket konten siap rekam (Hook, Skrip Teleprompter, & Caption) dalam hitungan detik—langsung dari HP tanpa perlu skill copywriting.'}
              </p>

              {/* 3 Pillars */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-100 flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-purple-900">✨ AI Generasi Terbaru</span>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Menganalisis foto produk &amp; menyesuaikan gaya bahasa lokal (Gen Z, Mahasiswa, Pekerja, Ibu Rumah Tangga).
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-100 flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-rose-900">🛡️ Anti-Shadowban</span>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Otomatis menyaring kata sensitif marketplace agar jangkauan video tetap aman dan konsisten.
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-100 flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-amber-900">📱 100% Mobile Web</span>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Ringan tanpa instal aplikasi, lengkap dengan Teleprompter layar penuh &amp; ekspor jadwal Excel (.csv).
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer (2 Baris Rapi & Proporsional) */}
            <div className="flex flex-col gap-3 px-5 py-4 bg-slate-50/80 border-t border-slate-100 shrink-0">
              <span className="text-xs font-medium text-slate-400 text-center whitespace-nowrap">
                v2.0 • Dibuat untuk Kreator Lokal
              </span>
              <div className="flex items-center gap-2.5 w-full">
                <button
                  type="button"
                  onClick={() => setIsAboutModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAboutModalOpen(false);
                    onOpenWorkspace();
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-600 via-pink-600 to-purple-700 hover:opacity-95 active:scale-[0.98] text-white text-xs sm:text-sm font-bold text-center shadow-md shadow-rose-500/20 transition-all cursor-pointer whitespace-nowrap"
                >
                  Coba Gratis Sekarang →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
