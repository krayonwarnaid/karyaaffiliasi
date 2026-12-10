import { createClient } from '@supabase/supabase-js';
import type { AccountStatus, SiteContent } from '../types';
import {
  DEFAULT_SITE_CONTENT,
  normalizeSiteContent,
  SITE_CONTENT_ROW_ID,
} from '../data/siteContent';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://trhsacyiutirdpispftl.supabase.co';

const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRyaHNhY3lpdXRpcmRwaXNwZnRsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MTExNzIsImV4cCI6MjExMjQ4NzE3Mn0.0_cJ-S5B5taJ2K4lEZUsU80keHLORPALoLeyjfrRzQg';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export function isSubscriptionActive(validUntil?: string | null): boolean {
  if (!validUntil) return false;
  const expiry = new Date(validUntil).getTime();
  return Number.isFinite(expiry) && expiry > Date.now();
}

export function formatValidUntilShort(validUntil: string): string {
  const parsed = new Date(validUntil);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
  });
}

export function normalizeAccountStatus(raw: unknown): AccountStatus | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const tokensRaw = obj.free_tokens_left;
  const freeTokens =
    typeof tokensRaw === 'number' && Number.isFinite(tokensRaw)
      ? Math.max(0, Math.floor(tokensRaw))
      : 0;
  const validUntil =
    typeof obj.valid_until === 'string' && obj.valid_until.trim() ? obj.valid_until : null;
  const planType = typeof obj.plan_type === 'string' ? obj.plan_type : null;
  const isSubscribed =
    typeof obj.is_subscribed === 'boolean'
      ? obj.is_subscribed
      : isSubscriptionActive(validUntil);

  return {
    is_subscribed: isSubscribed,
    free_tokens_left: freeTokens,
    valid_until: validUntil,
    plan_type: planType,
  };
}

export async function fetchUserSubscription(userId: string): Promise<AccountStatus> {
  const firstAttempt = await supabase
    .from('user_subscriptions')
    .select('free_tokens_left, valid_until, plan_type')
    .eq('user_id', userId)
    .maybeSingle();

  if (!firstAttempt.error) {
    return (
      normalizeAccountStatus(firstAttempt.data) ?? {
        free_tokens_left: 3,
        valid_until: null,
        plan_type: 'free',
      }
    );
  }

  // Fallback jika skema tabel memakai kolom id sebagai foreign key ke auth.users
  if (firstAttempt.error.code === '42703') {
    const secondAttempt = await supabase
      .from('user_subscriptions')
      .select('free_tokens_left, valid_until, plan_type')
      .eq('id', userId)
      .maybeSingle();

    if (!secondAttempt.error) {
      return (
        normalizeAccountStatus(secondAttempt.data) ?? {
          free_tokens_left: 3,
          valid_until: null,
          plan_type: 'free',
        }
      );
    }
  }

  return {
    free_tokens_left: 3,
    valid_until: null,
    plan_type: 'free',
  };
}

export async function fetchSiteContent(): Promise<SiteContent> {
  try {
    const { data, error } = await supabase
      .from('site_content')
      .select('content')
      .eq('id', SITE_CONTENT_ROW_ID)
      .maybeSingle();

    if (error || !data?.content) {
      return DEFAULT_SITE_CONTENT;
    }

    return normalizeSiteContent(data.content);
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export async function upsertSiteContent(
  content: SiteContent
): Promise<{ content: SiteContent; errorMessage?: string }> {
  const normalized = normalizeSiteContent(content);
  const { error } = await supabase.from('site_content').upsert({
    id: SITE_CONTENT_ROW_ID,
    content: normalized,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    return {
      content: normalized,
      errorMessage: error.message || 'Gagal menyimpan perubahan ke database.',
    };
  }

  return { content: normalized };
}

