import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  ShieldCheck,
  Smartphone,
  Users,
  Video,
} from 'lucide-react';
import type { PlanType, SiteContent } from '../types';
import { sanitizeSafeHttpUrl } from '../data/siteContent';

interface LandingPageProps {
  siteContent: SiteContent;
  onOpenWorkspace: () => void;
  onSelectPlan: (plan: PlanType) => void;
}

interface MiniDemoItem {
  id: string;
  label: string;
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
  { number: '01.', icon: Smartphone },
  { number: '02.', icon: Users },
  { number: '03.', icon: Video },
  { number: '04.', icon: ShieldCheck },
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

const FAQ_ITEMS = [
  {
    question: 'Apakah bisa dipakai 100% lewat HP tanpa laptop?',
    answer:
      'Bisa banget! Seluruh tampilan KaryaAfiliasi dirancang khusus untuk layar ponsel. Kamu bisa langsung unggah screenshot dari galeri HP, menyalin skrip dan caption sekali sentuh, mengunduh jadwal Excel, hingga membaca naskah lewat Teleprompter layar penuh langsung dari browser HP.',
  },
  {
    question: 'Apakah perlu aplikasi berbayar tambahan seperti Canva Pro?',
    answer:
      'Tidak perlu sama sekali. Semua kebutuhan mulai dari membaca detail foto produk, meracik skrip multi-karakter, membaca naskah di Teleprompter, sampai menyimpan arsip konten rapi dalam format Excel sudah tersedia lengkap di KaryaAfiliasi.',
  },
  {
    question: 'Bagaimana cara kerja 1 screenshot langsung jadi skrip?',
    answer:
      'Kamu cukup ambil tangkapan layar halaman produk di Shopee, TikTok Shop, atau Tokopedia yang menampilkan nama produk, harga diskon, dan promo ongkir. Asisten cerdas kami otomatis membaca semua detail di gambar tersebut lalu menyusunnya menjadi skrip video siap rekam sesuai karakter pembeli pilihanmu.',
  },
  {
    question: 'Apakah skripnya aman dari deteksi duplikat / shadowban?',
    answer:
      'Aman. Setiap segmen usia dan karakter pembeli dibuat dengan kalimat pembuka, sapaan (seperti gue/lo, aku/kamu, atau Bunda), serta sudut pandang cerita yang berbeda-beda, ditambah fitur Cek Aman bawaan agar video untuk satu produk yang sama tetap terlihat segar di algoritma.',
  },
];

export function LandingPage({
  siteContent,
  onOpenWorkspace,
  onSelectPlan,
}: LandingPageProps) {
  const [selectedDemoId, setSelectedDemoId] = useState<string>(MINI_DEMO_ITEMS[0].id);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const pricingPlans: PricingPlan[] = [
    {
      id: 'trial',
      name: 'Uji Coba',
      price: 'Rp0',
      subtitle: 'Coba langsung kualitas skrip jualan tanpa biaya.',
      features: [
        '3x Token Generate Penuh',
        'Tanpa Kartu Kredit',
        'Langsung Coba Fitur Screenshot & Teleprompter',
      ],
      ctaLabel: 'Mulai Uji Coba Gratis',
    },
    {
      id: '15-days',
      name: siteContent.pricing.plan15Name,
      price: siteContent.pricing.plan15Price,
      subtitle: 'Pas untuk kejar target komisi harian & konten rutin.',
      features: [
        'Akses Penuh 15 Hari',
        'Semua Karakter Pembeli',
        'Teleprompter Studio',
        'Unduh Excel',
      ],
      ctaLabel: `Pilih ${siteContent.pricing.plan15Name}`,
    },
    {
      id: '30-days',
      name: siteContent.pricing.plan30Name,
      price: siteContent.pricing.plan30Price,
      originalPrice: siteContent.pricing.plan30OriginalPrice || undefined,
      badge: 'Paling Hemat • Best Value',
      subtitle: 'Pilihan favorit kreator aktif untuk upload setiap hari.',
      features: [
        'Akses Penuh 30 Hari',
        'Simpan Riwayat Tanpa Batas',
        'Prioritas Kecepatan AI',
        'Bonus Update Fitur Baru',
      ],
      ctaLabel: `Pilih ${siteContent.pricing.plan30Name}`,
      highlighted: true,
    },
  ];

  const safeWhatsappUrl = sanitizeSafeHttpUrl(siteContent.support.whatsappUrl);

  const activeDemo =
    MINI_DEMO_ITEMS.find((item) => item.id === selectedDemoId) || MINI_DEMO_ITEMS[0];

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
    <div className="relative min-h-screen flex flex-col studio-mesh-bg text-slate-900 overflow-x-hidden">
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
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#beranda"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            KaryaAfiliasi
          </a>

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
            <a
              href="#faq"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="inline-flex items-center justify-center px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              Masuk / Buka Aplikasi
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* 1. Hero Section */}
        <section
          id="beranda"
          className="max-w-4xl mx-auto px-4 sm:px-6 pt-10 pb-10 sm:pt-16 sm:pb-14 text-center"
        >
          <div className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur-xl border border-white/90 shadow-xs mb-5">
            <span className="text-xs font-semibold text-amber-900 tracking-tight">
              {siteContent.hero.badge}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight leading-[1.15] max-w-3xl mx-auto text-balance">
            {siteContent.hero.title}
          </h1>

          <p className="text-sm sm:text-lg text-slate-600 mt-4 sm:mt-5 max-w-2xl mx-auto leading-relaxed">
            {siteContent.hero.subtitle}
          </p>

          <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 min-h-[52px] text-sm sm:text-base font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-2xl transition-all cursor-pointer shadow-md whitespace-nowrap"
            >
              <span>{siteContent.hero.ctaLabel}</span>
            </button>
          </div>
        </section>

        {/* 2. Interactive Mini-Demo (Trust Builder) */}
        <section id="demo" className="max-w-4xl mx-auto px-4 sm:px-6 pb-14 sm:pb-20">
          <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl p-5 sm:p-8 shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
            <div className="text-center sm:text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/60">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  Coba Lihat Hasilnya Sekarang (Tanpa Login)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Ketuk salah satu produk contoh di bawah untuk langsung melihat skrip siap rekamnya.
                </p>
              </div>
            </div>

            {/* 3 Sample Product Buttons */}
            <div
              className="grid grid-cols-3 gap-1.5 p-1 bg-slate-900/5 rounded-2xl border border-white/70 mt-5"
              role="tablist"
              aria-label="Produk contoh demo"
            >
              {MINI_DEMO_ITEMS.map((item) => {
                const active = item.id === activeDemo.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedDemoId(item.id)}
                    className={`min-h-[44px] px-2 sm:px-4 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap truncate cursor-pointer active:scale-[0.98] ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Instant Preview Content */}
            <div className="mt-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-900">{activeDemo.productTitle}</span>
                <span>Target: {activeDemo.targetBuyer}</span>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/75 border border-amber-200/70">
                <span className="block text-[11px] font-semibold text-amber-900 mb-1">
                  Hook Pembuka (3 Detik Pertama)
                </span>
                <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                  {activeDemo.hook}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/80 border border-white">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-semibold text-slate-500">
                    Skrip Video Siap Baca (~20 Detik)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyDemo('script', activeDemo.script20s)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-slate-950 bg-slate-100/80 hover:bg-slate-200/70 rounded-xl cursor-pointer transition-colors"
                  >
                    {copiedKey === 'script' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Tersalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin Skrip</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">{activeDemo.script20s}</p>
              </div>

              <div className="p-4 rounded-2xl bg-white/70 border border-white/90">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-semibold text-slate-500">
                    Caption Siap Salin
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyDemo('caption', activeDemo.caption)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:text-slate-950 bg-slate-100/80 hover:bg-slate-200/70 rounded-xl cursor-pointer transition-colors"
                  >
                    {copiedKey === 'caption' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Tersalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin Caption</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {activeDemo.caption}
                </p>
              </div>

              <div className="pt-2 flex justify-center sm:justify-end">
                <button
                  type="button"
                  onClick={onOpenWorkspace}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[48px] text-sm font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-2xl transition-all cursor-pointer shadow-sm whitespace-nowrap"
                >
                  <span>Pakai Foto Produkmu Sendiri →</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Keunggulan Utama (Bento Grid 4 Kartu: 2x2 di HP, 4 Kolom di Desktop) */}
        <section id="keunggulan" className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 sm:pb-20">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              {siteContent.features.sectionTitle}
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              {siteContent.features.sectionSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {FEATURE_META.map((meta, idx) => {
              const Icon = meta.icon;
              const featureItem = siteContent.features.items[idx];
              return (
                <article
                  key={meta.number}
                  className="bg-white/85 backdrop-blur-md border border-slate-200/70 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-[0_8px_32px_rgba(15,23,42,0.05)] flex flex-col gap-2.5 sm:gap-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-amber-700/90 tabular-nums">
                      {meta.number}
                    </span>
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-100/80 border border-slate-200/70 flex items-center justify-center text-slate-800 shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold leading-snug text-slate-900 tracking-tight">
                    {featureItem?.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {featureItem?.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* 4. Daftar Harga Paket (3 Kartu Kaca dengan Price Anchoring) */}
        <section id="harga" className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 sm:pb-20">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Pilih Paket Sesuai Ritme Ngontenmu
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Mulai gratis dulu untuk rasakan hasilnya, lalu pilih paket akses penuh kapan saja.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-stretch">
            {pricingPlans.map((plan) => (
              <article
                key={plan.id}
                className={`rounded-3xl p-6 flex flex-col justify-between gap-6 transition-all ${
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

                  <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    {plan.subtitle}
                  </p>

                  <ul className="mt-5 pt-5 border-t border-slate-200/60 flex flex-col gap-2.5">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-800">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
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
            ))}
          </div>
        </section>

        {/* 5. FAQ Accordion (4 Pertanyaan Umum) */}
        <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
          <div className="text-center mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Pertanyaan yang Sering Ditanyakan
            </h2>
          </div>

          <div className="flex flex-col gap-3">
            {FAQ_ITEMS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={faq.question}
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
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 border-t border-white/80 bg-white/55 backdrop-blur-xl">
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
              onClick={onOpenWorkspace}
              className="font-semibold text-slate-900 hover:underline cursor-pointer"
            >
              Buka Aplikasi
            </button>
            {safeWhatsappUrl && (
              <a
                href={safeWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                Bantuan WhatsApp
              </a>
            )}
          </div>
          <span>© {new Date().getFullYear()} KaryaAfiliasi. Asisten Konten Kreator Lokal.</span>
        </div>
      </footer>
    </div>
  );
}
