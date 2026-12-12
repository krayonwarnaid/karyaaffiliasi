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

export function normalizeTargetCampaign(rawItem: unknown): TargetCampaign {
  const item = (rawItem && typeof rawItem === 'object' ? rawItem : {}) as Partial<TargetCampaign> &
    Record<string, unknown>;
  const rawScript = (
    item.video_script && typeof item.video_script === 'object' ? item.video_script : {}
  ) as Partial<TargetCampaign['video_script']>;
  const rawCaptions = (
    item.captions && typeof item.captions === 'object' ? item.captions : {}
  ) as Partial<TargetCampaign['captions']>;

  const rawNarration =
    typeof rawScript.spoken_narration_full === 'string'
      ? rawScript.spoken_narration_full
      : typeof item.spoken_narration_full === 'string'
        ? item.spoken_narration_full
        : '';

  const hooks = Array.isArray(item.hooks)
    ? (item.hooks as unknown[])
        .map((h) => {
          if (typeof h === 'string' && h.trim()) {
            return {
              type: 'Problem-Agitate (Curhat Masalah)' as TargetCampaign['hooks'][number]['type'],
              text: h.trim(),
            };
          }
          if (h && typeof h === 'object') {
            const hookObj = h as { type?: unknown; text?: unknown };
            return {
              type: ((typeof hookObj.type === 'string' && hookObj.type.trim()) ||
                'Problem-Agitate (Curhat Masalah)') as TargetCampaign['hooks'][number]['type'],
              text: typeof hookObj.text === 'string' ? hookObj.text : '',
            };
          }
          return null;
        })
        .filter((h): h is TargetCampaign['hooks'][number] => Boolean(h))
    : [];

  const rawTeleprompterLines = Array.isArray(rawScript.teleprompter_lines)
    ? rawScript.teleprompter_lines.filter((l): l is string => typeof l === 'string' && l.trim() !== '')
    : [];

  const narration = rawNarration.trim()
    ? rawNarration
    : rawTeleprompterLines.join(' ').trim();

  const teleprompterLines =
    rawTeleprompterLines.length > 0
      ? rawTeleprompterLines
      : narration
        ? narration
            .split(/(?<=[.!?])\s+/)
            .map((part) => part.trim())
            .filter(Boolean)
        : [];

  const words = countWordsSimple(narration);
  const estimatedSeconds = Math.max(12, Math.min(30, Math.round(words / 2.6)));

  const pinnedComments = Array.isArray(item.pinned_comments)
    ? item.pinned_comments.filter((c): c is string => typeof c === 'string')
    : [];

  return {
    target_audience:
      typeof item.target_audience === 'string' && item.target_audience.trim()
        ? item.target_audience
        : typeof item.persona === 'string' && item.persona.trim()
          ? item.persona
          : 'Target Pembeli',
    pain_point_angle: typeof item.pain_point_angle === 'string' ? item.pain_point_angle : '',
    hooks,
    video_script: {
      estimated_duration_sec:
        words > 0
          ? estimatedSeconds
          : typeof rawScript.estimated_duration_sec === 'number'
            ? rawScript.estimated_duration_sec
            : 20,
      visual_direction:
        typeof rawScript.visual_direction === 'string' ? rawScript.visual_direction : '',
      on_screen_text: typeof rawScript.on_screen_text === 'string' ? rawScript.on_screen_text : '',
      spoken_narration_full: narration,
      teleprompter_lines: teleprompterLines,
    },
    captions: {
      tiktok_shopee:
        typeof rawCaptions.tiktok_shopee === 'string' ? rawCaptions.tiktok_shopee : '',
      instagram_reels:
        typeof rawCaptions.instagram_reels === 'string' ? rawCaptions.instagram_reels : '',
    },
    pinned_comments: pinnedComments,
  };
}

function looksLikeTargetCampaign(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.target_audience === 'string' ||
    typeof obj.persona === 'string' ||
    (obj.video_script !== null && typeof obj.video_script === 'object') ||
    Array.isArray(obj.hooks) ||
    typeof obj.spoken_narration_full === 'string'
  );
}

export function normalizeGeneratedCampaigns(
  raw: unknown,
  fallbackMeta?: { productName?: string; coreSellingPoint?: string }
): GeneratedCampaignOutput {
  const unwrapped = unwrapGeminiCandidateOrResult(raw);
  const fallbackName = fallbackMeta?.productName?.trim() || 'Produk Pilihan';
  const fallbackPoint =
    fallbackMeta?.coreSellingPoint?.trim() ||
    'Produk unggulan siap dipromosikan ke berbagai segmen pembeli.';

  if (Array.isArray(unwrapped) && unwrapped.length > 0 && unwrapped.every(looksLikeTargetCampaign)) {
    return [
      {
        product_summary: {
          product_name: fallbackName,
          core_selling_point: fallbackPoint,
        },
        campaigns_by_target: unwrapped.map(normalizeTargetCampaign),
      },
    ];
  }

  const list = Array.isArray(unwrapped) ? unwrapped : [unwrapped];
  const normalized = list
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .map((entry): CampaignOutputItem => {
      const summaryObj = (
        entry.product_summary && typeof entry.product_summary === 'object'
          ? entry.product_summary
          : {}
      ) as Record<string, unknown>;

      const productName =
        (typeof summaryObj.product_name === 'string' && summaryObj.product_name.trim()) ||
        (typeof entry.product_name === 'string' && entry.product_name.trim()) ||
        (typeof entry.productName === 'string' && entry.productName.trim()) ||
        fallbackName;

      const coreSellingPoint =
        (typeof summaryObj.core_selling_point === 'string' &&
          summaryObj.core_selling_point.trim()) ||
        (typeof entry.core_selling_point === 'string' && entry.core_selling_point.trim()) ||
        (typeof entry.productDetails === 'string' && entry.productDetails.trim()) ||
        fallbackPoint;

      const rawCampaigns = Array.isArray(entry.campaigns_by_target)
        ? entry.campaigns_by_target
        : Array.isArray(entry.scripts)
          ? entry.scripts
          : Array.isArray(entry.personas)
            ? entry.personas
            : looksLikeTargetCampaign(entry)
              ? [entry]
              : [];

      return {
        product_summary: {
          product_name: productName,
          core_selling_point: coreSellingPoint,
        },
        campaigns_by_target: rawCampaigns.map(normalizeTargetCampaign),
      };
    })
    .filter((item) => item.campaigns_by_target.length > 0);

  if (normalized.length === 0 || normalized[0].campaigns_by_target.length === 0) {
    throw new Error('Struktur skrip belum lengkap, silakan klik tombol Buat Skrip sekali lagi.');
  }

  return normalized;
}

function stripJsonFence(text: string): string {
  let cleaned = text.trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced?.[1]) {
    cleaned = fenced[1].trim();
  }
  return cleaned;
}

function safeJsonParse(rawText: string): unknown {
  const cleaned = stripJsonFence(rawText);
  try {
    return JSON.parse(cleaned);
  } catch {
    // Jika masih ada teks pembuka/penutup di luar blok JSON, coba ekstrak blok array/object terluar
    const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrayMatch) {
      return JSON.parse(arrayMatch[0]);
    }
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) {
      return JSON.parse(objMatch[0]);
    }
    throw new Error('Format respons AI belum lengkap. Silakan klik tombol Buat Skrip sekali lagi.');
  }
}

function unwrapGeminiCandidateOrResult(node: unknown, depth = 0): unknown {
  if (depth > 5 || node === null || node === undefined) {
    return node;
  }

  if (typeof node === 'string') {
    const trimmed = node.trim();
    if (!trimmed) return null;
    const parsed = safeJsonParse(trimmed);
    return unwrapGeminiCandidateOrResult(parsed, depth + 1);
  }

  if (Array.isArray(node)) {
    return node;
  }

  if (typeof node === 'object') {
    const obj = node as Record<string, unknown>;

    // Prioritas 1: Gemini REST candidates format -> candidates[0].content.parts[0].text
    if (Array.isArray(obj.candidates) && obj.candidates.length > 0) {
      const candidate = obj.candidates[0] as
        | { content?: { parts?: Array<{ text?: string }> } }
        | undefined;
      const parts = candidate?.content?.parts;
      if (Array.isArray(parts)) {
        const textPart = parts.find((p) => typeof p?.text === 'string' && p.text.trim())?.text;
        if (typeof textPart === 'string') {
          return unwrapGeminiCandidateOrResult(textPart, depth + 1);
        }
      }
    }

    // Prioritas 2: Wrapper { result: ... } (Edge Function format: { result: geminiData, account_status })
    if (obj.result !== undefined) {
      return unwrapGeminiCandidateOrResult(obj.result, depth + 1);
    }

    // Prioritas 3: Wrapper { data: ... } atau { text: ... }
    if (obj.data !== undefined) {
      return unwrapGeminiCandidateOrResult(obj.data, depth + 1);
    }
    if (typeof obj.text === 'string' && obj.text.trim()) {
      return unwrapGeminiCandidateOrResult(obj.text, depth + 1);
    }

    // Sudah berupa objek konten langsung (memiliki product_summary / campaigns_by_target / target_audience / product_name)
    return obj;
  }

  return node;
}

export function extractEdgePayloadAndStatus<T>(responseData: unknown): {
  payload: T;
  accountStatus: AccountStatus | null;
} {
  if (!responseData || (typeof responseData !== 'object' && typeof responseData !== 'string')) {
    throw new Error('Server AI sedang padat, silakan klik tombol Generate sekali lagi.');
  }

  const obj = (
    typeof responseData === 'object' ? responseData : {}
  ) as Record<string, unknown>;
  const accountStatus = normalizeAccountStatus(obj.account_status);

  const unwrapped = unwrapGeminiCandidateOrResult(responseData);
  if (!unwrapped) {
    throw new Error('Server AI sedang padat, silakan klik tombol Generate sekali lagi.');
  }

  return {
    payload: unwrapped as T,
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
