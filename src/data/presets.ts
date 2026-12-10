import type { PersonaOption, PlatformFocus } from '../types';

export const DEFAULT_PERSONAS: PersonaOption[] = [
  {
    id: 'gen-z-remaja',
    name: 'Gen Z & Remaja (Santai & FOMO)',
    pronounHint: 'gue/lo atau aku/kamu gaul & ekspresif',
    description:
      'Usia 15–24 tahun. Diksi santai kekinian, jujur tanpa basa-basi, peka tren viral, FOMO, dan suka review yang terasa dekat seperti curhatan teman.',
  },
  {
    id: 'mahasiswa-anak-kos',
    name: 'Mahasiswa & Anak Kos (Hemat & Praktis)',
    pronounHint: 'gue/lo atau aku/kamu santai akrab',
    description:
      'Usia 18–25 tahun. Diksi relate dengan kehidupan kos dan kuliah, fokus harga ramah kantong, multifungsi di ruang sempit, dan anti-ribet.',
  },
  {
    id: 'pekerja-kantoran',
    name: 'Pekerja Kantoran (Efisien & Anti-Ribet)',
    pronounHint: 'aku/kamu atau saya/kamu kasual rapi',
    description:
      'Usia 24–38 tahun. Diksi ringkas, solutif, dan langsung ke inti manfaat; fokus hemat waktu di jam sibuk, praktis dibawa komuter, dan rapi.',
  },
  {
    id: 'ibu-rumah-tangga',
    name: 'Ibu Rumah Tangga & Keluarga (Awet & Hemat)',
    pronounHint: 'aku/kamu atau Bunda/Mom hangat empatik',
    description:
      'Usia 26–45 tahun. Diksi hangat, teliti, dan meyakinkan; fokus keamanan untuk keluarga/anak, kualitas awet jangka panjang, serta irit pengeluaran rumah.',
  },
  {
    id: 'pemburu-promo',
    name: 'Pemburu Promo (Fokus Diskon & Gratis Ongkir)',
    pronounHint: 'aku/kamu atau gue/lo antusias gercep',
    description:
      'Lintas usia pemburu value. Diksi penuh urgensi positif yang menyorot perbandingan harga normal vs promo, voucher, gratis ongkir, dan takut kehabisan stok.',
  },
];

export const PLATFORM_OPTIONS: PlatformFocus[] = [
  'Semua Platform',
  'TikTok Shop',
  'Shopee Video',
  'Instagram Reels',
  'YouTube Shorts',
];

export interface ProductPreset {
  id: string;
  label: string;
  productName: string;
  productDetails: string;
  platformFocus: PlatformFocus;
}

export const PRODUCT_PRESETS: ProductPreset[] = [
  {
    id: 'blender-portable',
    label: 'Blender Mini',
    productName: 'Blender Juicer Portable 6 Mata Pisau USB Type-C',
    productDetails:
      'Harga promo Rp79.000 (harga normal Rp145.000, gratis ongkir). Kapasitas 380ml, baterai 2000mAh sekali cas bisa 10-12 kali ngejus, mata pisau stainless steel 304 kuat hancurin es batu kecil dan buah beku. Bisa langsung diminum dari botolnya, ringan masuk tas kerja/kuliah, gampang dicuci tinggal isi air + sabun lalu nyalakan 5 detik.',
    platformFocus: 'TikTok Shop',
  },
  {
    id: 'serum-niacinamide',
    label: 'Serum Wajah',
    productName: 'GlowBarrier Serum Niacinamide 10% + Zinc 1% 20ml',
    productDetails:
      'Harga Rp48.500 lagi bundling beli 1 gratis travel size. Tekstur cair ringan cepat meresap, tidak lengket di kulit berminyak/berjerawat, bantu memudarkan bekas jerawat kemerahan (PIE) dan mengontrol minyak berlebih di T-zone dalam 14 hari pemakaian rutin. Sudah BPOM dan aman untuk kulit sensitif tanpa alkohol/parfum.',
    platformFocus: 'Shopee Video',
  },
  {
    id: 'lampu-meja-led',
    label: 'Lampu Belajar',
    productName: 'Lampu Belajar & Kerja LED Clip-On 3 Mode Warna',
    productDetails:
      'Harga Rp64.000, baterai tahan hingga 8 jam tanpa colok listrik. Punya penjepit kuat untuk meja belajar/headboard kasur, leher fleksibel 360 derajat, 3 suhu warna (putih fokus, warm white santai, natural) dan dimmer sentuh biar mata nggak perih pas lembur atau baca malam.',
    platformFocus: 'Semua Platform',
  },
];
