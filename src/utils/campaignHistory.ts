import type { PlatformFocus, SavedCampaign } from '../types';
import { normalizeGeneratedCampaigns } from './aiScriptPrompt';

export const CAMPAIGN_HISTORY_STORAGE_KEY = 'karyaafiliasi_campaigns_v2';
const LEGACY_STORAGE_KEYS = ['karyaafiliasi_campaigns_v1', 'karyaafiliasi_campaigns'];
export const MAX_SAVED_CAMPAIGNS = 30;

const VALID_PLATFORM_FOCUS: PlatformFocus[] = [
  'Semua Platform',
  'TikTok Shop',
  'Shopee Video',
  'Instagram Reels',
  'YouTube Shorts',
];

export function normalizePlatformFocus(value: unknown): PlatformFocus {
  if (typeof value !== 'string') return 'Semua Platform';
  const trimmed = value.trim();
  const exact = VALID_PLATFORM_FOCUS.find((p) => p.toLowerCase() === trimmed.toLowerCase());
  if (exact) return exact;
  const lower = trimmed.toLowerCase();
  if (lower.includes('tiktok')) return 'TikTok Shop';
  if (lower.includes('shopee')) return 'Shopee Video';
  if (lower.includes('reel') || lower.includes('instagram')) return 'Instagram Reels';
  if (lower.includes('short') || lower.includes('youtube')) return 'YouTube Shorts';
  return 'Semua Platform';
}

function normalizeIsoDate(value: unknown): string {
  if (typeof value === 'string' && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  } else if (typeof value === 'number' && Number.isFinite(value)) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return new Date().toISOString();
}

export function normalizeSavedCampaign(raw: unknown, fallbackIndex = 0): SavedCampaign | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  const rawProductName =
    (typeof obj.productName === 'string' && obj.productName.trim()) ||
    (typeof obj.product_name === 'string' && obj.product_name.trim()) ||
    '';

  const rawProductDetails =
    (typeof obj.productDetails === 'string' && obj.productDetails.trim()) ||
    (typeof obj.product_details === 'string' && obj.product_details.trim()) ||
    '';

  const rawResultCandidate =
    obj.result !== undefined
      ? obj.result
      : obj.results !== undefined
        ? obj.results
        : obj.personas !== undefined
          ? obj.personas
          : obj.campaigns_by_target !== undefined
            ? obj
            : obj.data;

  try {
    const normalizedResult = normalizeGeneratedCampaigns(rawResultCandidate, {
      productName: rawProductName || undefined,
      coreSellingPoint: rawProductDetails || undefined,
    });

    const summary = normalizedResult[0]?.product_summary;
    const resolvedName = rawProductName || summary?.product_name || 'Produk Pilihan';
    const resolvedDetails = rawProductDetails || summary?.core_selling_point || '';
    const rawId = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : '';
    const createdAt = normalizeIsoDate(obj.createdAt ?? obj.created_at ?? obj.timestamp);
    const id = rawId || `cmp-legacy-${new Date(createdAt).getTime()}-${fallbackIndex}`;
    const userEmail =
      typeof obj.userEmail === 'string' && obj.userEmail.trim()
        ? obj.userEmail.trim().toLowerCase()
        : typeof obj.user_email === 'string' && obj.user_email.trim()
          ? obj.user_email.trim().toLowerCase()
          : null;

    return {
      id,
      createdAt,
      productName: resolvedName,
      productDetails: resolvedDetails,
      platformFocus: normalizePlatformFocus(obj.platformFocus ?? obj.platform_focus),
      result: normalizedResult,
      userEmail,
    };
  } catch {
    return null;
  }
}

export function loadSavedCampaignsFromStorage(): SavedCampaign[] {
  const keysToRead = [CAMPAIGN_HISTORY_STORAGE_KEY, ...LEGACY_STORAGE_KEYS];
  const merged: SavedCampaign[] = [];
  const seenIds = new Set<string>();

  for (const key of keysToRead) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed: unknown = JSON.parse(raw);
      const entries = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { items?: unknown[] }).items)
          ? (parsed as { items: unknown[] }).items
          : [];

      entries.forEach((entry, idx) => {
        const normalized = normalizeSavedCampaign(entry, idx);
        if (!normalized || seenIds.has(normalized.id)) return;
        seenIds.add(normalized.id);
        merged.push(normalized);
      });
    } catch {
      // Skip malformed storage payloads safely
    }
  }

  return merged
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, MAX_SAVED_CAMPAIGNS);
}

export function persistSavedCampaignsToStorage(campaigns: SavedCampaign[]): void {
  const limits = [MAX_SAVED_CAMPAIGNS, 20, 10, 5, 1];
  for (const limit of limits) {
    try {
      const slice = campaigns.slice(0, limit);
      localStorage.setItem(CAMPAIGN_HISTORY_STORAGE_KEY, JSON.stringify(slice));
      return;
    } catch {
      // Retry with fewer entries if localStorage quota is tight
    }
  }
}

export function filterCampaignsForUser(
  campaigns: SavedCampaign[],
  userEmail?: string | null
): SavedCampaign[] {
  const normalizedEmail = (userEmail || '').trim().toLowerCase();
  if (!normalizedEmail) return campaigns;
  return campaigns.filter((item) => {
    const owner = (item.userEmail || '').trim().toLowerCase();
    // Tampilkan riwayat milik akun aktif serta riwayat lama yang belum memiliki tag email
    return !owner || owner === normalizedEmail;
  });
}

export function getCampaignTargets(campaign: SavedCampaign): string[] {
  const list = campaign?.result?.[0]?.campaigns_by_target;
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => (typeof item?.target_audience === 'string' ? item.target_audience.trim() : ''))
    .filter(Boolean);
}

export function formatCampaignDate(createdAt: string): string {
  const parsed = new Date(createdAt);
  if (Number.isNaN(parsed.getTime())) {
    return 'Baru saja';
  }
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
