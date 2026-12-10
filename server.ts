import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type {
  CampaignOutputItem,
  GenerateCampaignRequest,
  GeneratedCampaignOutput,
  RegeneratePersonaRequest,
  TargetCampaign,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = 'gemini-2.5-flash';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const MAX_RETRIES = 3;
const INITIAL_BACKOFF_MS = 2000;

const FRIENDLY_BUSY_ERROR = 'Server AI sedang padat, silakan klik tombol Generate sekali lagi.';

const SYSTEM_INSTRUCTION = `Anda adalah "Affiliator Content Strategist & Viral Copywriter" spesialis pasar Indonesia (TikTok Shop, Shopee Video, Instagram Reels, dan YouTube Shorts).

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

const targetCampaignSchema = {
  type: Type.OBJECT,
  properties: {
    target_audience: {
      type: Type.STRING,
      description: 'Nama segmen target (misal: Mahasiswa Anak Kos).',
    },
    pain_point_angle: {
      type: Type.STRING,
      description: 'Masalah utama spesifik yang dirasakan target ini.',
    },
    hooks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: {
            type: Type.STRING,
            description:
              'Salah satu dari: "Problem-Agitate (Curhat Masalah)", "FOMO / Racun Halus", atau "Promo / Urgensi".',
          },
          text: {
            type: Type.STRING,
            description: 'Kalimat pembuka 3 detik pertama yang natural dan memancing stop-scroll.',
          },
        },
        required: ['type', 'text'],
      },
      description: 'Tepat 3 variasi hook sesuai tipe yang ditentukan.',
    },
    video_script: {
      type: Type.OBJECT,
      properties: {
        estimated_duration_sec: {
          type: Type.INTEGER,
          description: 'Estimasi durasi baca natural dalam detik (15-25 detik).',
        },
        visual_direction: {
          type: Type.STRING,
          description: 'Arahan singkat pengambilan gambar/B-roll untuk kreator.',
        },
        on_screen_text: {
          type: Type.STRING,
          description: 'Teks besar singkat yang ditempel di layar video.',
        },
        spoken_narration_full: {
          type: Type.STRING,
          description: 'Naskah utuh 45-65 kata (durasi 15-25 detik) untuk tombol Copy cepat.',
        },
        teleprompter_lines: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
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
      type: Type.OBJECT,
      properties: {
        tiktok_shopee: {
          type: Type.STRING,
          description: 'Caption singkat + CTA klik keranjang + 4 hashtag relevan.',
        },
        instagram_reels: {
          type: Type.STRING,
          description: 'Caption sedikit lebih storytelling + pertanyaan pancingan + 5 hashtag.',
        },
      },
      required: ['tiktok_shopee', 'instagram_reels'],
    },
    pinned_comments: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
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

const campaignResponseSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      product_summary: {
        type: Type.OBJECT,
        properties: {
          product_name: {
            type: Type.STRING,
            description: 'Nama produk yang dirapikan.',
          },
          core_selling_point: {
            type: Type.STRING,
            description: '1 kalimat nilai jual utama paling mematikan.',
          },
        },
        required: ['product_name', 'core_selling_point'],
      },
      campaigns_by_target: {
        type: Type.ARRAY,
        items: targetCampaignSchema,
      },
    },
    required: ['product_summary', 'campaigns_by_target'],
  },
};

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum tersedia di environment server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function normalizeTargetCampaign(item: TargetCampaign): TargetCampaign {
  const narration = item.video_script?.spoken_narration_full || '';
  const words = countWords(narration);
  const estimatedSeconds = Math.max(12, Math.min(30, Math.round(words / 2.6)));
  return {
    ...item,
    video_script: {
      ...item.video_script,
      estimated_duration_sec: words > 0 ? estimatedSeconds : item.video_script.estimated_duration_sec || 20,
    },
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isAuthError(error: unknown): boolean {
  const status = (error as { status?: number } | null)?.status;
  if (status === 401 || status === 403) return true;
  const lower = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('403') ||
    lower.includes('401')
  );
}

function isNotFoundError(error: unknown): boolean {
  const status = (error as { status?: number } | null)?.status;
  if (status === 404) return true;
  const lower = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return lower.includes('not_found') || lower.includes('404');
}

function isTransientOrOverloadError(error: unknown): boolean {
  const status = (error as { status?: number } | null)?.status;
  if (status === 503 || status === 429 || status === 500 || status === 502 || status === 504) {
    return true;
  }
  const lower = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    lower.includes('503') ||
    lower.includes('429') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('timeout') ||
    lower.includes('econnreset') ||
    lower.includes('fetch failed') ||
    lower.includes('empty_response') ||
    lower.includes('invalid_json')
  );
}

async function generateJsonWithResilience<T>(params: {
  ai: GoogleGenAI;
  parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>;
  responseSchema: Record<string, unknown>;
}): Promise<T> {
  const { ai, parts, responseSchema } = params;
  let lastError: unknown = null;
  let forceFallback = false;

  // 1 percobaan awal + maksimal 3 kali retry (total 4 percobaan)
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const useFallbackModel = forceFallback || attempt >= 2;
    const model = useFallbackModel ? FALLBACK_MODEL : PRIMARY_MODEL;

    try {
      const response = await ai.models.generateContent({
        model,
        contents: { parts },
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        throw new Error('empty_response');
      }

      try {
        return JSON.parse(rawJson) as T;
      } catch {
        throw new Error('invalid_json');
      }
    } catch (err) {
      lastError = err;

      if (isAuthError(err)) {
        throw err;
      }

      if (isNotFoundError(err)) {
        forceFallback = true;
      }

      const canRetry = attempt < MAX_RETRIES && (isTransientOrOverloadError(err) || isNotFoundError(err));
      if (!canRetry) {
        throw err;
      }

      // Exponential backoff mulai 2 detik: 2000ms -> 4000ms -> 8000ms
      const delayMs = isNotFoundError(err) ? 500 : INITIAL_BACKOFF_MS * Math.pow(2, attempt);
      console.warn(
        `[Gemini Retry] Percobaan ${attempt + 1} gagal (${model}), menunggu ${delayMs}ms sebelum coba lagi...`
      );
      await sleep(delayMs);
    }
  }

  throw lastError ?? new Error(FRIENDLY_BUSY_ERROR);
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const lower = rawMessage.toLowerCase();

  if (isAuthError(error)) {
    return {
      status: 403,
      message:
        'API key Gemini tidak valid atau belum aktif. Silakan periksa API key pada panel Settings > Secrets.',
    };
  }
  if (lower.includes('gemini_api_key')) {
    return {
      status: 500,
      message: rawMessage,
    };
  }
  return {
    status: 503,
    message: FRIENDLY_BUSY_ERROR,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/generate', async (req, res) => {
    try {
      const body = req.body as GenerateCampaignRequest;
      const productName = (body.productName || '').trim();
      const productDetails = (body.productDetails || '').trim();
      const platformFocus = body.platformFocus || 'Semua Platform';
      const personas = Array.isArray(body.personas) ? body.personas : [];
      const autoSelectTargets = Boolean(body.autoSelectTargets) || personas.length === 0;
      const hasImage = Boolean(body.productImage?.data && body.productImage?.mimeType);
      const hasText = Boolean(productName || productDetails);

      if (!hasImage && !hasText) {
        res.status(400).json({
          error: 'Unggah foto produk atau isi info produk terlebih dahulu.',
        });
        return;
      }
      if (!autoSelectTargets && personas.length > 8) {
        res.status(400).json({ error: 'Maksimal 8 target pembeli sekaligus.' });
        return;
      }

      const ai = getAiClient();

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

NAMA PRODUK (INPUT TEKS): ${productName || '(Baca otomatis dari gambar screenshot produk)'}
FOKUS PLATFORM UTAMA: ${platformFocus}
DETAIL, MANFAAT, HARGA & PROMO TAMBAHAN:
${productDetails || '(Gunakan seluruh detail, harga, promo, varian, rating, dan klaim manfaat yang terbaca dari screenshot produk)'}

${targetInstructionBlock}

CATATAN PENTING:
- Setiap target_audience wajib memakai diksi, sapaan/kata ganti, struktur kalimat pembuka, dan sudut pandang emosional yang berbeda sesuai usia dan karakternya (anti-shadowban).
- spoken_narration_full harus natural 45–65 kata (15–25 detik saat dibaca lisan), selaras dengan 5 baris teleprompter_lines.
- hooks wajib memiliki tepat 3 item: "Problem-Agitate (Curhat Masalah)", "FOMO / Racun Halus", dan "Promo / Urgensi".
- captions wajib mencakup versi tiktok_shopee (dengan 4 hashtag relevan) dan instagram_reels (dengan 5 hashtag relevan).
- pinned_comments wajib berisi 2 komentar pancingan.`;

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (hasImage && body.productImage) {
        parts.push({
          inlineData: {
            mimeType: body.productImage.mimeType,
            data: body.productImage.data,
          },
        });
      }
      parts.push({ text: promptText });

      const parsed = await generateJsonWithResilience<GeneratedCampaignOutput | CampaignOutputItem>({
        ai,
        parts,
        responseSchema: campaignResponseSchema,
      });

      const list: GeneratedCampaignOutput = Array.isArray(parsed) ? parsed : [parsed];
      const normalized: GeneratedCampaignOutput = list.map((item) => ({
        ...item,
        campaigns_by_target: (item.campaigns_by_target || []).map(normalizeTargetCampaign),
      }));

      res.json(normalized);
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/regenerate-persona', async (req, res) => {
    try {
      const body = req.body as RegeneratePersonaRequest;
      const productName = (body.productName || '').trim();
      const productDetails = (body.productDetails || '').trim();
      const platformFocus = body.platformFocus || 'Semua Platform';
      const persona = body.persona;
      const existingHooks = Array.isArray(body.existingHooks) ? body.existingHooks : [];
      const hasImage = Boolean(body.productImage?.data && body.productImage?.mimeType);
      const hasText = Boolean(productName || productDetails);

      if ((!hasImage && !hasText) || !persona?.name) {
        res.status(400).json({ error: 'Data produk atau screenshot dan persona wajib tersedia.' });
        return;
      }

      const ai = getAiClient();

      const multimodalNote = hasImage
        ? 'Baca detail nama produk, harga promo/coret, gratis ongkir, rating, varian, dan klaim manfaat dari screenshot produk yang dilampirkan, lalu gabungkan dengan catatan teks berikut jika ada.\n\n'
        : '';

      const promptText = `${multimodalNote}Buat ulang 1 variasi konten BARU yang segar (anti-shadowban) khusus untuk segmen usia & karakter pembeli berikut:

NAMA PRODUK: ${productName || '(Baca otomatis dari screenshot)'}
FOKUS PLATFORM: ${platformFocus}
DETAIL PRODUK:
${productDetails || '(Gunakan detail yang terbaca dari screenshot produk)'}

TARGET PEMBELI:
target_audience: "${persona.name}"
sapaan & gaya bahasa sesuai usia/karakter: "${persona.pronounHint}"
karakter & sudut pandang emosional: ${persona.description}

HOOK YANG SUDAH DIPAKAI TARGET LAIN (DILARANG MENIRU STRUKTUR ATAU KATA PEMBUKANYA):
${existingHooks.length > 0 ? existingHooks.map((h, i) => `${i + 1}. "${h}"`).join('\n') : '(Belum ada)'}

Pastikan diksi, sapaan, dan sudut pandang emosional sesuai dengan usia dan karakter target pembeli ini, spoken_narration_full 45–65 kata (15–25 detik), teleprompter_lines terdiri dari 5 baris (Hook, Masalah, Solusi, Bukti/Keunggulan, CTA), 3 hooks sesuai tipe, 2 captions (tiktok_shopee + instagram_reels), dan 2 pinned_comments.`;

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (hasImage && body.productImage) {
        parts.push({
          inlineData: {
            mimeType: body.productImage.mimeType,
            data: body.productImage.data,
          },
        });
      }
      parts.push({ text: promptText });

      const parsed = await generateJsonWithResilience<TargetCampaign>({
        ai,
        parts,
        responseSchema: targetCampaignSchema,
      });

      res.json(normalizeTargetCampaign(parsed));
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
