import type { SiteContent, SiteContentFeatureItem } from '../types';

export const ADMIN_EMAIL = 'krayonwarna.id@gmail.com';
export const SITE_CONTENT_ROW_ID = 'landing_page';

export const DEFAULT_HERO_IMAGE_URL = '/hero-mascot.png';

export const DEFAULT_TRIAL_SUBTITLE =
  'Hanya untuk tes rasa. Terlalu terbatas jika dipakai kejar komisi serius.';
export const DEFAULT_TRIAL_FEATURES: string[] = [
  'Cuma 3x Generate — sekali habis langsung terkunci',
  'Terbatas 1 gaya bahasa dasar (rawan terasa kaku)',
  'Bebas Tagihan & Tanpa Auto-Debet',
  'Cukup untuk membuktikan AI kami jauh lebih tajam dari mikir manual',
];

export const DEFAULT_PLAN_15_SUBTITLE =
  'Jangan biarkan momentum FYP lewat cuma gara-gara buntu ide naskah.';
export const DEFAULT_PLAN_15_FEATURES: string[] = [
  'Bebas Generate 15 Hari Penuh — anti kehabisan bahan upload harian',
  'Buka Semua Karakter Pembeli — cegah salah target audiens (Gen Z hingga Ibu Rumah Tangga)',
  'Teleprompter Anti-Gagap — sekali rekam langsung jadi tanpa ngulang puluhan kali',
  'Filter Anti-Shadowban Otomatis — lindungi akun dari kata sensitif pemutus jangkauan',
  'Ekspor Jadwal Excel (.csv) — rapikan rencana konten agar tidak bolong upload',
];

export const DEFAULT_PLAN_30_SUBTITLE =
  'Selisih cuma Rp14 ribuan dari paket 15 hari, tapi amankan mesin kontenmu sebulan penuh.';
export const DEFAULT_PLAN_30_FEATURES: string[] = [
  '30 Hari Nonstop Tanpa Batas — saingi kreator top yang upload 3–5 video setiap hari',
  'Kunci Semua Persona Pembeli — sulap 1 produk jadi puluhan sudut pandang jualan berbeda',
  'Perisai Anti-Shadowban & Anti-Duplikat — cegah video kena batas jangkauan TikTok/Shopee',
  'Teleprompter Studio Layar Penuh — baca skrip natural tanpa ketahuan membaca teks',
  'Database Jadwal Excel Lengkap — tinggal eksekusi rekam tanpa pusing mikir besok posting apa',
  'Prioritas Akses Pembaruan AI Terbaru — selalu selangkah di depan kompetitor manual',
];

export const DEFAULT_WINME_LINK_15 = 'https://winme.id/bayaronline/pl/INV-20261211-237785';
export const DEFAULT_WINME_LINK_30 = 'https://winme.id/bayaronline/pl/INV-20261211-237786';

export const DEFAULT_SITE_CONTENT: SiteContent = {
  hero_image_url: DEFAULT_HERO_IMAGE_URL,
  hero: {
    badge: 'Jurus Sakti Para Master Affiliator TikTok Shop, Shopee Video & Reels',
    title: 'Cukup 1 Screenshot Produk, Jadi Paket Konten Siap Rekam dalam 5 Detik.',
    subtitle:
      'Berhenti buang waktu mikirin ide skrip. Unggah foto halaman produkmu, pilih karakter pembeli, dan baca naskahnya langsung lewat Teleprompter bawaan di HP.',
    ctaLabel: '✨ Klaim 3x Uji Coba Gratis',
  },
  features: {
    sectionTitle: 'Kenapa Affiliator Pakai KaryaAfiliasi?',
    sectionSubtitle:
      'Dirancang khusus untuk mempercepat proses bikin video harian langsung dari genggaman HP.',
    items: [
      {
        title: 'Tanpa Ketik Manual',
        description:
          'Upload screenshot Shopee/TikTok, harga promo & keunggulan otomatis terbaca.',
      },
      {
        title: 'Sesuai Karakter Pembeli',
        description:
          'Gaya bahasa otomatis menyesuaikan target usia (Gen Z, Mahasiswa, Pekerja, hingga Ibu Rumah Tangga).',
      },
      {
        title: 'Teleprompter Studio',
        description:
          'Baca skrip langsung di layar HP dengan kecepatan gulir otomatis, anti-gagap saat rekaman.',
      },
      {
        title: 'Anti-Shadowban & Siap Upload',
        description:
          'Deteksi kata sensitif TikTok/Shopee secara otomatis dan salin atau ekspor jadwal konten ke Excel (.csv).',
      },
    ],
  },
  pricing: {
    plan15Name: 'Paket 15 Hari',
    plan15Price: 'Rp39.000',
    plan15Subtitle: DEFAULT_PLAN_15_SUBTITLE,
    plan_15_subtitle: DEFAULT_PLAN_15_SUBTITLE,
    plan15Features: DEFAULT_PLAN_15_FEATURES,
    plan_15_features: DEFAULT_PLAN_15_FEATURES,
    plan30Name: 'Paket 30 Hari',
    plan30Price: 'Rp59.000',
    plan30OriginalPrice: 'Rp99.000',
    plan30Subtitle: DEFAULT_PLAN_30_SUBTITLE,
    plan_30_subtitle: DEFAULT_PLAN_30_SUBTITLE,
    plan30Features: DEFAULT_PLAN_30_FEATURES,
    plan_30_features: DEFAULT_PLAN_30_FEATURES,
    trialSubtitle: DEFAULT_TRIAL_SUBTITLE,
    trial_subtitle: DEFAULT_TRIAL_SUBTITLE,
    trialFeatures: DEFAULT_TRIAL_FEATURES,
    trial_features: DEFAULT_TRIAL_FEATURES,
    winme_link_15: DEFAULT_WINME_LINK_15,
    winme_link_30: DEFAULT_WINME_LINK_30,
  },
  trial_subtitle: DEFAULT_TRIAL_SUBTITLE,
  trial_features: DEFAULT_TRIAL_FEATURES,
  plan_15_subtitle: DEFAULT_PLAN_15_SUBTITLE,
  plan_15_features: DEFAULT_PLAN_15_FEATURES,
  plan_30_subtitle: DEFAULT_PLAN_30_SUBTITLE,
  plan_30_features: DEFAULT_PLAN_30_FEATURES,
  winme_link_15: DEFAULT_WINME_LINK_15,
  winme_link_30: DEFAULT_WINME_LINK_30,
  support: {
    whatsappUrl: 'https://wa.me/6281234567890',
  },
  about_description:
    'KaryaAfiliasi dibangun untuk membantu kreator TikTok Shop, Shopee Video, IG Reels, dan YouTube Shorts mengubah 1 screenshot produk menjadi paket konten siap rekam (Hook, Skrip Teleprompter, & Caption) dalam hitungan detik—langsung dari HP tanpa perlu skill copywriting.',
};

function asText(val: unknown, fallback: string): string {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : fallback;
}

function asStringArray(raw: unknown, fallback: string[]): string[] {
  if (!Array.isArray(raw)) return [...fallback];
  const list = raw
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0);
  return list.length > 0 ? list : [...fallback];
}

export function sanitizeSafeHttpUrl(rawUrl: string | undefined | null): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const withProtocol =
      /^https?:\/\//i.test(trimmed) || !trimmed.includes(':')
        ? /^https?:\/\//i.test(trimmed)
          ? trimmed
          : `https://${trimmed}`
        : trimmed;
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeSafeImageSrc(
  rawUrl: string | undefined | null,
  fallback = DEFAULT_HERO_IMAGE_URL
): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function normalizeSiteContent(raw: unknown): SiteContent {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_SITE_CONTENT;
  }

  const obj = raw as Record<string, unknown>;
  const heroObj =
    obj.hero && typeof obj.hero === 'object' ? (obj.hero as Record<string, unknown>) : {};
  const featuresObj =
    obj.features && typeof obj.features === 'object'
      ? (obj.features as Record<string, unknown>)
      : {};
  const pricingObj =
    obj.pricing && typeof obj.pricing === 'object' ? (obj.pricing as Record<string, unknown>) : {};
  const supportObj =
    obj.support && typeof obj.support === 'object' ? (obj.support as Record<string, unknown>) : {};

  const rawItems = Array.isArray(featuresObj.items) ? featuresObj.items : [];
  const normalizeItem = (idx: number): SiteContentFeatureItem => {
    const candidate =
      rawItems[idx] && typeof rawItems[idx] === 'object'
        ? (rawItems[idx] as Record<string, unknown>)
        : {};
    const def = DEFAULT_SITE_CONTENT.features.items[idx];
    return {
      title: asText(candidate.title, def.title),
      description: asText(candidate.description, def.description),
    };
  };

  const whatsappRaw =
    typeof supportObj.whatsappUrl === 'string'
      ? supportObj.whatsappUrl
      : typeof obj.whatsapp_admin === 'string'
        ? obj.whatsapp_admin
        : DEFAULT_SITE_CONTENT.support.whatsappUrl;

  const rawHeroImage =
    typeof obj.hero_image_url === 'string'
      ? obj.hero_image_url
      : typeof heroObj.imageUrl === 'string'
        ? heroObj.imageUrl
        : DEFAULT_HERO_IMAGE_URL;
  const safeHeroImage =
    sanitizeSafeImageSrc(rawHeroImage, DEFAULT_HERO_IMAGE_URL) || DEFAULT_HERO_IMAGE_URL;

  return {
    hero_image_url: safeHeroImage,
    hero: {
      badge: asText(heroObj.badge, DEFAULT_SITE_CONTENT.hero.badge),
      title: asText(heroObj.title, DEFAULT_SITE_CONTENT.hero.title),
      subtitle: asText(heroObj.subtitle, DEFAULT_SITE_CONTENT.hero.subtitle),
      ctaLabel: asText(heroObj.ctaLabel, DEFAULT_SITE_CONTENT.hero.ctaLabel),
    },
    features: {
      sectionTitle: asText(
        featuresObj.sectionTitle,
        DEFAULT_SITE_CONTENT.features.sectionTitle
      ),
      sectionSubtitle: asText(
        featuresObj.sectionSubtitle,
        DEFAULT_SITE_CONTENT.features.sectionSubtitle
      ),
      items: [normalizeItem(0), normalizeItem(1), normalizeItem(2), normalizeItem(3)],
    },
    pricing: {
      plan15Name: asText(pricingObj.plan15Name, DEFAULT_SITE_CONTENT.pricing.plan15Name),
      plan15Price: asText(pricingObj.plan15Price, DEFAULT_SITE_CONTENT.pricing.plan15Price),
      plan15Subtitle: asText(
        obj.plan_15_subtitle || pricingObj.plan_15_subtitle || pricingObj.plan15Subtitle,
        DEFAULT_PLAN_15_SUBTITLE
      ),
      plan_15_subtitle: asText(
        obj.plan_15_subtitle || pricingObj.plan_15_subtitle || pricingObj.plan15Subtitle,
        DEFAULT_PLAN_15_SUBTITLE
      ),
      plan15Features: asStringArray(
        obj.plan_15_features || pricingObj.plan_15_features || pricingObj.plan15Features,
        DEFAULT_PLAN_15_FEATURES
      ),
      plan_15_features: asStringArray(
        obj.plan_15_features || pricingObj.plan_15_features || pricingObj.plan15Features,
        DEFAULT_PLAN_15_FEATURES
      ),
      plan30Name: asText(pricingObj.plan30Name, DEFAULT_SITE_CONTENT.pricing.plan30Name),
      plan30Price: asText(pricingObj.plan30Price, DEFAULT_SITE_CONTENT.pricing.plan30Price),
      plan30OriginalPrice:
        typeof pricingObj.plan30OriginalPrice === 'string'
          ? pricingObj.plan30OriginalPrice.trim()
          : DEFAULT_SITE_CONTENT.pricing.plan30OriginalPrice,
      plan30Subtitle: asText(
        obj.plan_30_subtitle || pricingObj.plan_30_subtitle || pricingObj.plan30Subtitle,
        DEFAULT_PLAN_30_SUBTITLE
      ),
      plan_30_subtitle: asText(
        obj.plan_30_subtitle || pricingObj.plan_30_subtitle || pricingObj.plan30Subtitle,
        DEFAULT_PLAN_30_SUBTITLE
      ),
      plan30Features: asStringArray(
        obj.plan_30_features || pricingObj.plan_30_features || pricingObj.plan30Features,
        DEFAULT_PLAN_30_FEATURES
      ),
      plan_30_features: asStringArray(
        obj.plan_30_features || pricingObj.plan_30_features || pricingObj.plan30Features,
        DEFAULT_PLAN_30_FEATURES
      ),
      trialSubtitle: asText(
        obj.trial_subtitle || pricingObj.trial_subtitle || pricingObj.trialSubtitle,
        DEFAULT_TRIAL_SUBTITLE
      ),
      trial_subtitle: asText(
        obj.trial_subtitle || pricingObj.trial_subtitle || pricingObj.trialSubtitle,
        DEFAULT_TRIAL_SUBTITLE
      ),
      trialFeatures: asStringArray(
        obj.trial_features || pricingObj.trial_features || pricingObj.trialFeatures,
        DEFAULT_TRIAL_FEATURES
      ),
      trial_features: asStringArray(
        obj.trial_features || pricingObj.trial_features || pricingObj.trialFeatures,
        DEFAULT_TRIAL_FEATURES
      ),
    },
    support: {
      whatsappUrl: whatsappRaw.trim() ? sanitizeSafeHttpUrl(whatsappRaw) : '',
    },
    about_description: asText(
      obj.about_description,
      DEFAULT_SITE_CONTENT.about_description || ''
    ),
    trial_subtitle: asText(
      obj.trial_subtitle || obj.trialSubtitle || pricingObj.trial_subtitle || pricingObj.trialSubtitle,
      DEFAULT_TRIAL_SUBTITLE
    ),
    trial_features: asStringArray(
      obj.trial_features || obj.trialFeatures || pricingObj.trial_features || pricingObj.trialFeatures,
      DEFAULT_TRIAL_FEATURES
    ),
    plan_15_subtitle: asText(
      obj.plan_15_subtitle || obj.plan15Subtitle || pricingObj.plan_15_subtitle || pricingObj.plan15Subtitle,
      DEFAULT_PLAN_15_SUBTITLE
    ),
    plan_15_features: asStringArray(
      obj.plan_15_features || obj.plan15Features || pricingObj.plan_15_features || pricingObj.plan15Features,
      DEFAULT_PLAN_15_FEATURES
    ),
    plan_30_subtitle: asText(
      obj.plan_30_subtitle || obj.plan30Subtitle || pricingObj.plan_30_subtitle || pricingObj.plan30Subtitle,
      DEFAULT_PLAN_30_SUBTITLE
    ),
    plan_30_features: asStringArray(
      obj.plan_30_features || obj.plan30Features || pricingObj.plan_30_features || pricingObj.plan30Features,
      DEFAULT_PLAN_30_FEATURES
    ),
    winme_link_15: sanitizeSafeHttpUrl(asText(obj.winme_link_15 || pricingObj.winme_link_15, DEFAULT_WINME_LINK_15)) || DEFAULT_WINME_LINK_15,
    winme_link_30: sanitizeSafeHttpUrl(asText(obj.winme_link_30 || pricingObj.winme_link_30, DEFAULT_WINME_LINK_30)) || DEFAULT_WINME_LINK_30,
  };
}
