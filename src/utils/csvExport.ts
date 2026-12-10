import type { GeneratedCampaignOutput, TargetCampaign } from '../types';

const CSV_HEADERS = [
  'Nama_Produk',
  'Keunggulan_Utama',
  'Target_Audiens',
  'Masalah_Utama',
  'Hook_1_Curhat',
  'Hook_2_FOMO',
  'Hook_3_Promo',
  'Teks_Layar',
  'Arahan_Visual',
  'Skrip_Video_Utuh',
  'Caption_TikTok_Shopee',
  'Caption_IG_Reels',
  'Komentar_Pancingan',
] as const;

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '""';
  }
  const normalized = String(value).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const escaped = normalized.replace(/"/g, '""');
  return `"${escaped}"`;
}

function getHookByType(target: TargetCampaign, keyword: string, fallbackIndex: number): string {
  const hooks = target.hooks || [];
  const found = hooks.find((h) =>
    (h.type || '').toLowerCase().includes(keyword.toLowerCase())
  );
  return found?.text ?? hooks[fallbackIndex]?.text ?? '';
}

function buildProductSlug(data: GeneratedCampaignOutput): string {
  const productName = data[0]?.product_summary?.product_name || 'produk';
  const slug = productName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || 'produk';
}

export function convertCampaignToCsv(data: GeneratedCampaignOutput): string {
  const rows: string[] = [CSV_HEADERS.map((h) => escapeCsvCell(h)).join(',')];

  for (const item of data) {
    const productName = item.product_summary?.product_name ?? '';
    const coreSellingPoint = item.product_summary?.core_selling_point ?? '';

    for (const target of item.campaigns_by_target || []) {
      const hook1 = getHookByType(target, 'curhat', 0);
      const hook2 = getHookByType(target, 'fomo', 1);
      const hook3 = getHookByType(target, 'promo', 2);
      const pinnedCombined = (target.pinned_comments || [])
        .map((c) => c.trim())
        .filter(Boolean)
        .join('\n');

      const cells = [
        productName,
        coreSellingPoint,
        target.target_audience,
        target.pain_point_angle,
        hook1,
        hook2,
        hook3,
        target.video_script?.on_screen_text ?? '',
        target.video_script?.visual_direction ?? '',
        target.video_script?.spoken_narration_full ?? '',
        target.captions?.tiktok_shopee ?? '',
        target.captions?.instagram_reels ?? '',
        pinnedCombined,
      ];

      rows.push(cells.map((cell) => escapeCsvCell(cell)).join(','));
    }
  }

  return '\uFEFF' + rows.join('\r\n');
}

export function downloadCampaignCsv(data: GeneratedCampaignOutput): void {
  const csvWithBom = convertCampaignToCsv(data);
  const blob = new Blob([csvWithBom], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `konten-affiliate-${buildProductSlug(data)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadCampaignJson(data: GeneratedCampaignOutput): void {
  const formattedJson = JSON.stringify(data, null, 2);
  const blob = new Blob([formattedJson], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${buildProductSlug(data)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
