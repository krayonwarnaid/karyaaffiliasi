import type {
  AccountStatus,
  CampaignOutputItem,
  GeneratedCampaignOutput,
  PersonaOption,
  PlatformFocus,
  TargetCampaign,
} from '../types';
import { normalizeAccountStatus } from '../lib/supabase';

const SYSTEM_INSTRUCTION_TEXT = `Anda adalah "Affiliator Content Strategist & Viral Copywriter" spesialis pasar Indonesia (TikTok Shop, Shopee Video, Instagram Reels, dan YouTube Shorts).

TUGAS UTAMA:
Mengubah 1 informasi produk menjadi paket lengkap konten promosi untuk BEBERAPA SEGMEN USIA & KARAKTER PEMBELI sekaligus dalam sekali generate.

ATURAN BAHASA & GAYA PENULISAN (WAJIB):
1. Sesuaikan DIKSI (pilihan kosakata), SAPAAN/KATA GANTI (misal: "gue/lo", "aku/kamu", "Kak", "Bunda/Mom", atau "Bapak/Ibu" yang santun), dan SUDUT PANDANG EMOSIONAL secara akurat dengan usia dan karakter tiap target pembeli.
2. Gunakan bahasa Indonesia percakapan sehari-hari yang natural, luwes, dan persuasif ala kreator konten lokal—jangan terdengar seperti robot atau iklan kaku.
3. HINDARI bahasa kaku terjemahan atau kata-kata klise AI seperti "Di era digital ini", "Mari kita telusuri", "Solusi revolusioner", atau "Tingkatkan pengalaman Anda".
4. Terapkan logika ANTI-SHADOWBAN: Variasikan struktur kalimat, diksi pembuka, sapaan, dan sudut pandang emosional pada setiap segmen pembeli agar tidak terdeteksi sebagai konten duplikat/spam oleh algoritma.
5. Fokus pada manfaat nyata (benefit) dan penyelesaian masalah (pain point), bukan sekadar membacakan spesifikasi teknis.
6. Pastikan setiap skrip video (spoken_narration_full) memiliki durasi baca natural sekitar 15–25 detik (45–65 kata) dengan pembagian Hook (0-3 detik), Body/Value (3-18 detik), dan Call-to-Action/CTA (18-25 detik).
7. Pastikan teleprompter_lines tepat berisi 5 baris berurutan:
   - Baris 1: Hook (0-3 detik)
   - Baris 2: Masalah (pain point)
   - Baris 3: Solusi produk
   - Baris 4: Bukti / Keunggulan nyata
   - Baris 5: CTA Keranjang / Etalase
8. Pastikan setiap persona punya 3 hooks dengan tipe persis:
   - "Problem-Agitate (Curhat Masalah)"
   - "FOMO / Racun Halus"
   - "Promo / Urgensi"
9. Pastikan pinned_comments berisi tepat 2 komentar pancingan.

ATURAN OUTPUT:
Keluarkan hasil HANYA dalam format JSON valid sesuai skema yang ditentukan. Jangan tambahkan teks pembuka atau penutup di luar JSON.`;

const TARGET_CAMPAIGN_SCHEMA = {
  type: 'OBJECT',
  properties: {
    target_audience: {
      type: 'STRING',
      description: 'Nama segmen target (misal: Mahasiswa & Anak Kos).',
    },
    pain_point_angle: {
      type: 'STRING',
      description: 'Masalah utama spesifik yang dirasakan target ini.',
    },
    hooks: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          type: {
            type: 'STRING',
            description:
              'Salah satu dari: "Problem-Agitate (Curhat Masalah)", "FOMO / Racun Halus", atau "Promo / Urgensi".',
          },
          text: {
            type: 'STRING',
            description: 'Kalimat pembuka 3 detik pertama yang natural dan memancing stop-scroll.',
          },
        },
        required: ['type', 'text'],
      },
      description: 'Tepat 3 variasi hook sesuai tipe yang ditentukan.',
    },
    video_script: {
      type: 'OBJECT',
      properties: {
        estimated_duration_sec: {
          type: 'INTEGER',
          description: 'Estimasi durasi baca natural dalam detik (15-25 detik).',
        },
        visual_direction: {
          type: 'STRING',
          description: 'Arahan singkat pengambilan gambar/B-roll untuk kreator.',
        },
        on_screen_text: {
          type: 'STRING',
          description: 'Teks besar singkat yang ditempel di layar video.',
        },
        spoken_narration_full: {
          type: 'STRING',
          description: 'Naskah utuh 45-65 kata (durasi 15-25 detik) untuk tombol Copy cepat.',
        },
        teleprompter_lines: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description:
            '5 baris berurutan: Baris 1 (Hook), Baris 2 (Masalah), Baris 3 (Solusi produk), Baris 4 (Bukti/Keunggulan), Baris 5 (CTA Keranjang).',
        },
      },
      required: [
        'estimated_duration_sec',
        'visual_direction',
        'on_screen_text',
        'spoken_narration_full',
        'teleprompter_lines',
      ],
    },
    captions: {
      type: 'OBJECT',
      properties: {
        tiktok_shopee: {
          type: 'STRING',
          description: 'Caption singkat + CTA klik keranjang + 4 hashtag relevan.',
        },
        instagram_reels: {
          type: 'STRING',
          description: 'Caption sedikit lebih storytelling + pertanyaan pancingan + 5 hashtag.',
        },
      },
      required: ['tiktok_shopee', 'instagram_reels'],
    },
    pinned_comments: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description: '2 komentar pancingan (info stok/varian dan jawaban keraguan pembeli).',
    },
  },
  required: [
    'target_audience',
    'pain_point_angle',
    'hooks',
    'video_script',
    'captions',
    'pinned_comments',
  ],
};

const CAMPAIGN_RESPONSE_SCHEMA = {
  type: 'ARRAY',
  items: {
    type: 'OBJECT',
    properties: {
      product_summary: {
        type: 'OBJECT',
        properties: {
          product_name: {
            type: 'STRING',
            description: 'Nama produk yang dirapikan.',
          },
          core_selling_point: {
            type: 'STRING',
            description: '1 kalimat nilai jual utama paling mematikan.',
          },
        },
        required: ['product_name', 'core_selling_point'],
      },
      campaigns_by_target: {
        type: 'ARRAY',
        items: TARGET_CAMPAIGN_SCHEMA,
      },
    },
    required: ['product_summary', 'campaigns_by_target'],
  },
};

type ContentPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

export interface GenerateScriptEdgeBody {
  contents: Array<{ role: 'user'; parts: ContentPart[] }>;
  systemInstruction: { parts: Array<{ text: string }> };
  generationConfig: {
    responseMimeType: 'application/json';
    responseSchema: Record<string, unknown>;
    temperature: number;
  };
}

export function buildGenerateCampaignPayload(params: {
  productName: string;
  productDetails: string;
  platformFocus: PlatformFocus;
  personas: PersonaOption[];
  autoSelectTargets: boolean;
  productImage?: { mimeType: string; data: string };
}): GenerateScriptEdgeBody {
  const { productName, productDetails, platformFocus, personas, autoSelectTargets, productImage } =
    params;
  const hasImage = Boolean(productImage?.data && productImage?.mimeType);

  const targetInstructionBlock = autoSelectTargets
    ? `MODE TARGET OTOMATIS (AI PILIHKAN SEGMEN TERBAIK):
- Analisis karakter produk, rentang harga, kegunaan, dan siapa yang paling membutuhkan produk ini.
- PILIHKAN SENDIRI 3 hingga 4 segmen usia dan karakter pembeli yang paling potensial untuk produk ini (misalnya kombinasi segmen usia dan gaya hidup seperti Remaja/Gen Z, Mahasiswa/Anak Kos, Pekerja Kantoran, Ibu Rumah Tangga, Usia 40+, Pengendara Motor, Pemburu Promo, atau segmen spesifik lain yang paling relevan dengan produk).
- Masukkan 3–4 segmen pilihan tersebut ke dalam array campaigns_by_target dengan nama target_audience yang jelas (menyertakan karakter/usianya).
- Untuk SETIAP segmen, wajib sesuaikan diksi, sapaan/kata ganti, dan sudut pandang emosional agar terasa otentik untuk usia dan karakter pembelinya.`
    : `TARGET PEMBELI YANG DIPILIH PENGGUNA (WAJIB BUATKAN TEPAT ${personas.length} ITEM DI DALAM campaigns_by_target):
${personas
  .map(
    (p, index) =>
      `${index + 1}. target_audience: "${p.name}" | sapaan & gaya bahasa: "${p.pronounHint}" | karakter & sudut pandang: ${p.description}`
  )
  .join('\n')}
- Untuk SETIAP segmen di atas, wajib sesuaikan diksi, sapaan/kata ganti, dan sudut pandang emosional secara spesifik berdasarkan rentang usia dan karakter target pembeli tersebut.`;

  const multimodalInstruction = hasImage
    ? `INSTRUKSI PEMINDAIAN SCREENSHOT PRODUK (WAJIB):
- Analisis secara menyeluruh gambar screenshot halaman produk atau foto produk yang dilampirkan.
- Ekstrak semua detail visual yang terlihat: nama produk lengkap & merek, harga promo vs harga normal/harga coret, label diskon/voucher/gratis ongkir/COD, rating bintang & jumlah terjual, varian/ukuran/warna yang tampil, serta klaim manfaat utama yang tertulis di foto/deskripsi.
- Jadikan hasil pembacaan screenshot tersebut (digabung dengan catatan tambahan pengguna di bawah jika ada) sebagai sumber informasi produk utama.
- Rangkum nama produk yang rapi pada product_summary.product_name dan nilai jual paling kuat pada product_summary.core_selling_point.\n\n`
    : '';

  const promptText = `${multimodalInstruction}Buat paket lengkap konten promosi afiliasi pasar Indonesia dalam bentuk array JSON berisi 1 objek utama (product_summary & campaigns_by_target):

NAMA PRODUK (INPUT TEKS): ${productName.trim() || '(Baca otomatis dari gambar screenshot produk)'}
FOKUS PLATFORM UTAMA: ${platformFocus}
DETAIL, MANFAAT, HARGA & PROMO TAMBAHAN:
${productDetails.trim() || '(Gunakan seluruh detail, harga, promo, varian, rating, dan klaim manfaat yang terbaca dari screenshot produk)'}

${targetInstructionBlock}

CATATAN PENTING:
- Setiap target_audience wajib memakai diksi, sapaan/kata ganti, struktur kalimat pembuka, dan sudut pandang emosional yang berbeda sesuai usia dan karakternya (anti-shadowban).
- spoken_narration_full harus natural 45–65 kata (15–25 detik saat dibaca lisan), selaras dengan 5 baris teleprompter_lines.
- hooks wajib memiliki tepat 3 item: "Problem-Agitate (Curhat Masalah)", "FOMO / Racun Halus", dan "Promo / Urgensi".
- captions wajib mencakup versi tiktok_shopee (dengan 4 hashtag relevan) dan instagram_reels (dengan 5 hashtag relevan).
- pinned_comments wajib berisi 2 komentar pancingan.`;

  const parts: ContentPart[] = [];
  if (hasImage && productImage) {
    parts.push({
      inlineData: {
        mimeType: productImage.mimeType,
        data: productImage.data,
      },
    });
  }
  parts.push({ text: promptText });

  return {
    contents: [{ role: 'user', parts }],
    systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION_TEXT }] },
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: CAMPAIGN_RESPONSE_SCHEMA,
      temperature: 0.85,
    },
  };
}

export function buildRegeneratePersonaPayload(params: {
  productName: string;
  productDetails: string;
  platformFocus: PlatformFocus;
  persona: PersonaOption;
  existingHooks: string[];
  productImage?: { mimeType: string; data: string };
}): GenerateScriptEdgeBody {
  const { productName, productDetails, platformFocus, persona, existingHooks, productImage } =
    params;
  const hasImage = Boolean(productImage?.data && productImage?.mimeType);

  const multimodalNote = hasImage
    ? 'Baca detail nama produk, harga promo/coret, gratis ongkir, rating, varian, dan klaim manfaat dari screenshot produk yang dilampirkan, lalu gabungkan dengan catatan teks berikut jika ada.\n\n'
    : '';

  const promptText = `${multimodalNote}Buat ulang 1 variasi konten BARU yang segar (anti-shadowban) khusus untuk segmen usia & karakter pembeli berikut:

NAMA PRODUK: ${productName.trim() || '(Baca otomatis dari screenshot)'}
FOKUS PLATFORM: ${platformFocus}
DETAIL PRODUK:
${productDetails.trim() || '(Gunakan detail yang terbaca dari screenshot produk)'}

TARGET PEMBELI:
target_audience: "${persona.name}"
sapaan & gaya bahasa sesuai usia/karakter: "${persona.pronounHint}"
karakter & sudut pandang emosional: ${persona.description}

HOOK YANG SUDAH DIPAKAI TARGET LAIN (DILARANG MENIRU STRUKTUR ATAU KATA PEMBUKANYA):
${existingHooks.length > 0 ? existingHooks.map((h, i) => `${i + 1}. "${h}"`).join('\n') : '(Belum ada)'}

Pastikan diksi, sapaan, dan sudut pandang emosional sesuai dengan usia dan karakter target pembeli ini, spoken_narration_full 45–65 kata (15–25 detik), teleprompter_lines terdiri dari 5 baris (Hook, Masalah, Solusi, Bukti/Keunggulan, CTA), 3 hooks sesuai tipe, 2 captions (tiktok_shopee + instagram_reels), dan 2 pinned_comments.`;

  const parts: ContentPart[] = [];
  if (hasImage && productImage) {
    parts.push({
      inlineData: {
        mimeType: productImage.mimeType,
        data: productImage.data,
      },
    });
  }
  parts.push({ text: promptText });

  return {
    contents: [{ role: 'user', parts }],
    systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION_TEXT }] },
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: TARGET_CAMPAIGN_SCHEMA,
      temperature: 0.9,
    },
  };
}

function countWordsSimple(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function normalizeTargetCampaign(item: TargetCampaign): TargetCampaign {
  const narration = item.video_script?.spoken_narration_full || '';
  const words = countWordsSimple(narration);
  const estimatedSeconds = Math.max(12, Math.min(30, Math.round(words / 2.6)));
  return {
    ...item,
    video_script: {
      ...item.video_script,
      estimated_duration_sec:
        words > 0 ? estimatedSeconds : item.video_script?.estimated_duration_sec || 20,
    },
  };
}

export function normalizeGeneratedCampaigns(raw: unknown): GeneratedCampaignOutput {
  const list = Array.isArray(raw) ? (raw as CampaignOutputItem[]) : [raw as CampaignOutputItem];
  return list.map((item) => ({
    ...item,
    campaigns_by_target: (item.campaigns_by_target || []).map(normalizeTargetCampaign),
  }));
}

function stripJsonFence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

export function extractEdgePayloadAndStatus<T>(responseData: unknown): {
  payload: T;
  accountStatus: AccountStatus | null;
} {
  if (!responseData || typeof responseData !== 'object') {
    throw new Error('Server AI sedang padat, silakan klik tombol Generate sekali lagi.');
  }

  const obj = responseData as Record<string, unknown>;
  const accountStatus = normalizeAccountStatus(obj.account_status);

  // Format 1: Gemini REST candidates format
  const candidates = obj.candidates as
    | Array<{ content?: { parts?: Array<{ text?: string }> } }>
    | undefined;
  if (Array.isArray(candidates) && candidates.length > 0) {
    const rawText = candidates[0]?.content?.parts?.[0]?.text;
    if (typeof rawText === 'string' && rawText.trim()) {
      return {
        payload: JSON.parse(stripJsonFence(rawText)) as T,
        accountStatus,
      };
    }
  }

  // Format 2: { text: "..." } or { result: ... } or { data: ... }
  if (typeof obj.text === 'string' && obj.text.trim()) {
    return {
      payload: JSON.parse(stripJsonFence(obj.text)) as T,
      accountStatus,
    };
  }
  if (obj.result !== undefined) {
    const parsed =
      typeof obj.result === 'string'
        ? (JSON.parse(stripJsonFence(obj.result)) as T)
        : (obj.result as T);
    return { payload: parsed, accountStatus };
  }
  if (obj.data !== undefined) {
    const parsed =
      typeof obj.data === 'string'
        ? (JSON.parse(stripJsonFence(obj.data)) as T)
        : (obj.data as T);
    return { payload: parsed, accountStatus };
  }

  // Format 3: Direct JSON array or object
  return {
    payload: responseData as T,
    accountStatus,
  };
}

export async function inspectEdgeFunctionError(
  error: unknown,
  data: unknown
): Promise<{ isQuotaExhausted: boolean; isTransient: boolean; serverErrorMessage: string }> {
  let status: number | undefined;
  let bodyObj: Record<string, unknown> | null =
    data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
  let bodyText = '';

  const errObj = error as { message?: string; status?: number; context?: unknown } | null;
  if (typeof errObj?.status === 'number') {
    status = errObj.status;
  }

  const ctx = errObj?.context as Response | undefined;
  if (ctx && typeof ctx === 'object' && typeof ctx.status === 'number') {
    status = ctx.status;
    if (typeof ctx.clone === 'function') {
      try {
        bodyText = await ctx.clone().text();
        if (bodyText) {
          const parsed = JSON.parse(bodyText);
          if (parsed && typeof parsed === 'object') {
            bodyObj = parsed as Record<string, unknown>;
          }
        }
      } catch {
        // Ignore parse failure on error body
      }
    }
  }

  const combinedText = [
    errObj?.message || '',
    bodyText,
    typeof bodyObj?.error === 'string' ? bodyObj.error : '',
    typeof bodyObj?.code === 'string' ? bodyObj.code : '',
    typeof bodyObj?.message === 'string' ? bodyObj.message : '',
  ]
    .join(' ')
    .toUpperCase();

  const isQuotaExhausted =
    status === 403 ||
    combinedText.includes('QUOTA_EXHAUSTED') ||
    combinedText.includes('KUOTA HABIS');

  const isTransient =
    !isQuotaExhausted &&
    (status === 503 ||
      status === 429 ||
      status === 502 ||
      status === 504 ||
      combinedText.includes('503') ||
      combinedText.includes('429') ||
      combinedText.includes('OVERLOAD') ||
      combinedText.includes('HIGH DEMAND') ||
      combinedText.includes('UNAVAILABLE'));

  const serverErrorMessage =
    (typeof bodyObj?.message === 'string' && bodyObj.message) ||
    (typeof bodyObj?.error === 'string' && bodyObj.error) ||
    errObj?.message ||
    '';

  return { isQuotaExhausted, isTransient, serverErrorMessage };
}
