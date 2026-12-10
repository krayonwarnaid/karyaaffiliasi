import type { TargetCampaign } from '../types';

export const BANNED_AI_CLICHES = [
  'di era digital ini',
  'mari kita telusuri',
  'solusi revolusioner',
  'tingkatkan pengalaman anda',
  'temukan keajaiban',
  'jangan lewatkan kesempatan emas',
  'dalam dunia yang serba cepat',
  'tak dapat dipungkiri',
  'produk terbaik sepanjang masa',
];

export function countWords(text: string): number {
  return (text || '').trim().split(/\s+/).filter(Boolean).length;
}

export function estimateReadingSeconds(wordCount: number): number {
  return Math.max(10, Math.round((wordCount || 0) / 2.6));
}

export function findClichesInText(text: string): string[] {
  const normalized = (text || '').toLowerCase();
  return BANNED_AI_CLICHES.filter((phrase) => normalized.includes(phrase));
}

function tokenizeIndonesian(text: string): Set<string> {
  const cleaned = (text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
  return new Set(cleaned);
}

/**
 * Menghitung persentase keunikan diksi (100% - Jaccard similarity terhadap target audiens lain).
 */
export function calculateLexicalUniqueness(
  target: TargetCampaign,
  targetIndex: number,
  allCampaigns: TargetCampaign[]
): number {
  const safeAll = Array.isArray(allCampaigns) ? allCampaigns : [];
  const others = safeAll.filter((_, idx) => idx !== targetIndex);
  if (others.length === 0) return 100;

  const targetTokens = tokenizeIndonesian(target?.video_script?.spoken_narration_full || '');
  if (targetTokens.size === 0) return 100;

  let maxSimilarity = 0;

  for (const other of others) {
    const otherTokens = tokenizeIndonesian(other?.video_script?.spoken_narration_full || '');
    if (otherTokens.size === 0) continue;

    let intersection = 0;
    for (const token of targetTokens) {
      if (otherTokens.has(token)) {
        intersection++;
      }
    }
    const union = targetTokens.size + otherTokens.size - intersection;
    const similarity = union > 0 ? intersection / union : 0;
    if (similarity > maxSimilarity) {
      maxSimilarity = similarity;
    }
  }

  return Math.max(0, Math.min(100, Math.round((1 - maxSimilarity) * 100)));
}

export function getFirstThreeWords(text: string): string {
  return (text || '').trim().split(/\s+/).slice(0, 3).join(' ');
}
