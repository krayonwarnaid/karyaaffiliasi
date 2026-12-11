import React, { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  History,
  LogOut,
  Plus,
  ShieldCheck,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import type {
  AccountStatus,
  GeneratedCampaignOutput,
  PersonaOption,
  PlanType,
  PlatformFocus,
  SavedCampaign,
  SiteContent,
  TargetCampaign,
} from './types';
import { DEFAULT_PERSONAS } from './data/presets';
import { ADMIN_EMAIL, DEFAULT_SITE_CONTENT } from './data/siteContent';
import { countWords, estimateReadingSeconds } from './utils/textAudit';
import { downloadCampaignCsv, downloadCampaignJson } from './utils/csvExport';
import {
  fetchSiteContent,
  fetchUserSubscription,
  formatValidUntilShort,
  isSubscriptionActive,
  supabase,
  upsertSiteContent,
} from './lib/supabase';
import {
  buildGenerateCampaignPayload,
  buildRegeneratePersonaPayload,
  extractEdgePayloadAndStatus,
  inspectEdgeFunctionError,
  normalizeGeneratedCampaigns,
  normalizeTargetCampaign,
  type GenerateScriptEdgeBody,
} from './utils/aiScriptPrompt';
import { ProductBriefForm } from './components/ProductBriefForm';
import { EmptyWorkspace } from './components/EmptyWorkspace';
import { PersonaCard } from './components/PersonaCard';
import { AntiShadowbanMatrix } from './components/AntiShadowbanMatrix';
import { JsonOutputView } from './components/JsonOutputView';
import { TeleprompterModal } from './components/TeleprompterModal';
import { HistoryView } from './components/HistoryView';
import { GuidelinesView } from './components/GuidelinesView';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { UpgradeModal } from './components/UpgradeModal';
import { AdminCmsModal } from './components/AdminCmsModal';
import { SuccessRedirectPage } from './components/SuccessRedirectPage';
import { ErrorBoundary } from './components/ErrorBoundary';

type AppView = 'landing' | 'workspace';
type TopSection = 'generator' | 'history' | 'guidelines';
type WorkspaceTab = 'cards' | 'matrix' | 'json';

const STORAGE_KEY = 'karyaafiliasi_campaigns_v2';
const POST_AUTH_ACTION_KEY = 'ka_post_auth_action';
const FRIENDLY_BUSY_ERROR = 'Server AI sedang padat, silakan klik tombol Generate sekali lagi.';

class QuotaExhaustedError extends Error {
  constructor() {
    super('QUOTA_EXHAUSTED');
    this.name = 'QuotaExhaustedError';
  }
}

export default function App() {
  const [isSuccessRedirect, setIsSuccessRedirect] = useState(() => {
    return window.location.pathname === '/berhasil';
  });

  const [appView, setAppView] = useState<AppView>('landing');
  const [activeSection, setActiveSection] = useState<TopSection>('generator');
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('cards');
  const [selectedAudienceFilter, setSelectedAudienceFilter] = useState<string>('ALL');

  const [session, setSession] = useState<Session | null>(null);
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [showAdminCmsModal, setShowAdminCmsModal] = useState(false);
  const [cmsSuccessToast, setCmsSuccessToast] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeInitialPlan, setUpgradeInitialPlan] = useState<PlanType>('30_days');
  const [upgradeReasonQuota, setUpgradeReasonQuota] = useState(false);
  const [subscriptionNotice, setSubscriptionNotice] = useState<string | null>(null);
  const [accountStatus, setAccountStatus] = useState<AccountStatus>({
    free_tokens_left: 3,
    valid_until: null,
    plan_type: 'free',
  });

  const [productName, setProductName] = useState('');
  const [productDetails, setProductDetails] = useState('');
  const [platformFocus, setPlatformFocus] = useState<PlatformFocus>('Semua Platform');
  const [availablePersonas] = useState<PersonaOption[]>(DEFAULT_PERSONAS);
  const [isAutoTarget, setIsAutoTarget] = useState<boolean>(true);
  const [selectedPersonaIds, setSelectedPersonaIds] = useState<string[]>([]);
  const [customTargetText, setCustomTargetText] = useState<string>('');
  const [productImage, setProductImage] = useState<{
    mimeType: string;
    data: string;
    previewUrl: string;
    name: string;
  } | null>(null);

  const [result, setResult] = useState<GeneratedCampaignOutput | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [regeneratingIndex, setRegeneratingIndex] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [teleprompterCampaign, setTeleprompterCampaign] = useState<TargetCampaign | null>(null);

  const [savedCampaigns, setSavedCampaigns] = useState<SavedCampaign[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedCampaign[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedCampaigns));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedCampaigns]);

  const refreshSubscription = useCallback(async (userId: string) => {
    const status = await fetchUserSubscription(userId);
    setAccountStatus(status);
  }, []);

  const applyPostAuthAction = useCallback((activeSession: Session | null) => {
    if (!activeSession) return;
    let pendingAction: string | null = null;
    try {
      pendingAction = sessionStorage.getItem(POST_AUTH_ACTION_KEY);
      if (pendingAction) {
        sessionStorage.removeItem(POST_AUTH_ACTION_KEY);
      }
    } catch {
      // Ignore storage errors
    }

    if (pendingAction === 'workspace') {
      setShowAuthModal(false);
      setActiveSection('generator');
      setAppView('workspace');
    } else if (pendingAction === 'upgrade_15_days' || pendingAction === 'upgrade_30_days') {
      setShowAuthModal(false);
      setActiveSection('generator');
      setAppView('workspace');
      setUpgradeInitialPlan(pendingAction === 'upgrade_15_days' ? '15_days' : '30_days');
      setUpgradeReasonQuota(false);
      setShowUpgradeModal(true);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const initialSession = data.session ?? null;
      setSession(initialSession);
      if (initialSession) {
        applyPostAuthAction(initialSession);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (event === 'SIGNED_IN' && nextSession) {
        applyPostAuthAction(nextSession);
      }
      if (event === 'SIGNED_OUT') {
        setAccountStatus({ free_tokens_left: 3, valid_until: null, plan_type: 'free' });
        setShowUpgradeModal(false);
        setAppView('landing');
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [applyPostAuthAction]);

  useEffect(() => {
    if (session?.user?.id) {
      refreshSubscription(session.user.id);
    }
  }, [session?.user?.id, refreshSubscription]);

  useEffect(() => {
    let active = true;
    fetchSiteContent().then((loaded) => {
      if (active) {
        setSiteContent(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const activeCampaignGroup = result?.[0] ?? null;
  const targetCampaigns = activeCampaignGroup?.campaigns_by_target ?? [];

  const handleSelectAutoTarget = () => {
    setIsAutoTarget(true);
    setSelectedPersonaIds([]);
    setCustomTargetText('');
  };

  const handleTogglePersona = (id: string) => {
    setSelectedPersonaIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      setIsAutoTarget(next.length === 0 && customTargetText.trim() === '');
      return next;
    });
  };

  const handleCustomTargetChange = (val: string) => {
    setCustomTargetText(val);
    setIsAutoTarget(selectedPersonaIds.length === 0 && val.trim() === '');
  };

  const handleNewCampaign = () => {
    setProductName('');
    setProductDetails('');
    setPlatformFocus('Semua Platform');
    setIsAutoTarget(true);
    setSelectedPersonaIds([]);
    setCustomTargetText('');
    setProductImage(null);
    setResult(null);
    setErrorMessage(null);
    setWorkspaceTab('cards');
    setSelectedAudienceFilter('ALL');
    setActiveSection('generator');
  };

  const invokeGenerateEdgeWithRetry = async <T,>(
    payload: GenerateScriptEdgeBody
  ): Promise<T> => {
    const maxRetries = 3;
    let lastError: unknown = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const { data, error } = await supabase.functions.invoke('generate-script', {
        body: payload,
      });

      if (!error && data) {
        const extracted = extractEdgePayloadAndStatus<T>(data);
        if (extracted.accountStatus) {
          setAccountStatus(extracted.accountStatus);
        } else if (session?.user?.id) {
          refreshSubscription(session.user.id);
        }
        return extracted.payload;
      }

      const inspected = await inspectEdgeFunctionError(error, data);
      if (inspected.isQuotaExhausted) {
        throw new QuotaExhaustedError();
      }

      lastError = error;
      if (attempt < maxRetries && inspected.isTransient) {
        const delayMs = 2000 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }

      throw new Error(FRIENDLY_BUSY_ERROR);
    }

    throw lastError instanceof Error ? lastError : new Error(FRIENDLY_BUSY_ERROR);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      try {
        sessionStorage.setItem(POST_AUTH_ACTION_KEY, 'workspace');
      } catch {
        // Ignore storage errors
      }
      setShowAuthModal(true);
      return;
    }

    setErrorMessage(null);
    setIsGenerating(true);
    setActiveSection('generator');

    const selectedPresets = availablePersonas.filter((p) => selectedPersonaIds.includes(p.id));
    const customTargets: PersonaOption[] = customTargetText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .map((label, idx) => ({
        id: `custom-${idx}`,
        name: label,
        pronounHint:
          'sesuaikan secara alami dengan usia dan karakter target ini (aku/kamu, gue/lo, Kak, Bunda/Mom, atau Bapak/Ibu yang hangat)',
        description: `Segmen target khusus "${label}": sesuaikan diksi, sapaan, dan sudut pandang emosional agar otentik dengan kebutuhan dan usia pembeli ini.`,
      }));

    const chosenPersonas = [...selectedPresets, ...customTargets].slice(0, 8);
    const autoSelectTargets = isAutoTarget || chosenPersonas.length === 0;

    try {
      const edgeBody = buildGenerateCampaignPayload({
        productName,
        productDetails,
        platformFocus,
        personas: autoSelectTargets ? [] : chosenPersonas,
        autoSelectTargets,
        productImage: productImage
          ? { mimeType: productImage.mimeType, data: productImage.data }
          : undefined,
      });

      const rawResult = await invokeGenerateEdgeWithRetry<unknown>(edgeBody);
      const generated = normalizeGeneratedCampaigns(rawResult);
      setResult(generated);
      setWorkspaceTab('cards');
      setSelectedAudienceFilter('ALL');

      const resolvedProductName =
        productName.trim() ||
        generated[0]?.product_summary?.product_name ||
        'Produk dari Screenshot';

      const entry: SavedCampaign = {
        id: `cmp-${Date.now()}`,
        createdAt: new Date().toISOString(),
        productName: resolvedProductName,
        productDetails:
          productDetails.trim() ||
          generated[0]?.product_summary?.core_selling_point ||
          '',
        platformFocus,
        result: generated,
      };
      setSavedCampaigns((prev) => [entry, ...prev].slice(0, 20));
    } catch (err) {
      if (err instanceof QuotaExhaustedError) {
        setAccountStatus((prev) => ({ ...prev, free_tokens_left: 0 }));
        setUpgradeReasonQuota(true);
        setUpgradeInitialPlan('30_days');
        setShowUpgradeModal(true);
        return;
      }
      const msg = err instanceof Error ? err.message : '';
      const isTechnical =
        !msg || msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('json');
      setErrorMessage(isTechnical ? FRIENDLY_BUSY_ERROR : msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegeneratePersona = async (index: number) => {
    if (!activeCampaignGroup) return;
    if (!session) {
      setShowAuthModal(true);
      return;
    }

    const target = activeCampaignGroup?.campaigns_by_target?.[index];
    if (!target) return;

    const matchedPersona = availablePersonas.find(
      (p) => p.name.toLowerCase() === (target?.target_audience || '').toLowerCase()
    ) || {
      id: `target-${index}`,
      name: target?.target_audience || 'Target Pembeli',
      pronounHint: 'sesuaikan secara alami dengan usia, sapaan, dan karakter segmen ini',
      description: target?.pain_point_angle || '',
    };

    const existingHooks = (activeCampaignGroup?.campaigns_by_target || [])
      .filter((_, idx) => idx !== index)
      .flatMap((c) => (c?.hooks || []).map((h) => h?.text || '').filter(Boolean));

    setRegeneratingIndex(index);
    setErrorMessage(null);

    try {
      const edgeBody = buildRegeneratePersonaPayload({
        productName:
          productName || activeCampaignGroup?.product_summary?.product_name || 'Produk Pilihan',
        productDetails:
          productDetails || activeCampaignGroup?.product_summary?.core_selling_point || '',
        platformFocus,
        persona: matchedPersona,
        existingHooks,
        productImage: productImage
          ? { mimeType: productImage.mimeType, data: productImage.data }
          : undefined,
      });

      const rawTarget = await invokeGenerateEdgeWithRetry<unknown>(edgeBody);
      const unwrappedTarget = Array.isArray(rawTarget)
        ? (rawTarget[0] as Record<string, unknown>)?.campaigns_by_target
          ? ((rawTarget[0] as { campaigns_by_target?: unknown[] }).campaigns_by_target?.[0] ??
            rawTarget[0])
          : rawTarget[0]
        : (rawTarget as Record<string, unknown>)?.campaigns_by_target
          ? ((rawTarget as { campaigns_by_target?: unknown[] }).campaigns_by_target?.[0] ??
            rawTarget)
          : rawTarget;
      const updatedTarget = normalizeTargetCampaign(unwrappedTarget);

      setResult((prev) => {
        if (!prev || !prev[0]) return prev;
        const nextList = (prev[0].campaigns_by_target || []).map((item, idx) =>
          idx === index ? updatedTarget : item
        );
        return [{ ...prev[0], campaigns_by_target: nextList }, ...prev.slice(1)];
      });
    } catch (err) {
      if (err instanceof QuotaExhaustedError) {
        setAccountStatus((prev) => ({ ...prev, free_tokens_left: 0 }));
        setUpgradeReasonQuota(true);
        setUpgradeInitialPlan('30_days');
        setShowUpgradeModal(true);
        return;
      }
      const msg = err instanceof Error ? err.message : '';
      const isTechnical =
        !msg || msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('json');
      setErrorMessage(isTechnical ? FRIENDLY_BUSY_ERROR : msg);
    } finally {
      setRegeneratingIndex(null);
    }
  };

  const handleApplyHookToScript = (index: number, hookText: string) => {
    setResult((prev) => {
      if (!prev || !prev[0]) return prev;
      const nextList = (prev[0].campaigns_by_target || []).map((item, idx) => {
        if (idx !== index) return item;
        const lines = [...(item?.video_script?.teleprompter_lines || [])];
        const oldLine1 = lines[0] || '';
        lines[0] = hookText;

        const narration = item?.video_script?.spoken_narration_full || '';
        const updatedNarration =
          oldLine1 && narration.startsWith(oldLine1)
            ? `${hookText}${narration.slice(oldLine1.length)}`
            : [hookText, ...lines.slice(1)].join(' ');

        const words = countWords(updatedNarration);
        return {
          ...item,
          video_script: {
            ...(item?.video_script || {
              visual_direction: '',
              on_screen_text: '',
            }),
            spoken_narration_full: updatedNarration,
            teleprompter_lines: lines,
            estimated_duration_sec: estimateReadingSeconds(words),
          },
        };
      });
      return [{ ...prev[0], campaigns_by_target: nextList }, ...prev.slice(1)];
    });
  };

  const handleCopyAllScripts = async () => {
    if (!activeCampaignGroup) return;
    const text = (activeCampaignGroup.campaigns_by_target || [])
      .map((item, index) =>
        [
          `=== ${index + 1}. ${(item?.target_audience || 'Target Pembeli').toUpperCase()} ===`,
          `Pain Point: ${item?.pain_point_angle || ''}`,
          `Teks Layar: ${item?.video_script?.on_screen_text || ''}`,
          `Naskah Utuh: ${item?.video_script?.spoken_narration_full || ''}`,
          `Visual: ${item?.video_script?.visual_direction || ''}`,
          `Caption TikTok/Shopee: ${item?.captions?.tiktok_shopee || ''}`,
          `Caption IG Reels: ${item?.captions?.instagram_reels || ''}`,
          `Pinned Comment 1: ${item?.pinned_comments?.[0] || ''}`,
          `Pinned Comment 2: ${item?.pinned_comments?.[1] || ''}`,
        ].join('\n')
      )
      .join('\n\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleLoadCampaign = (campaign: SavedCampaign) => {
    setProductName(campaign?.productName || '');
    setProductDetails(campaign?.productDetails || '');
    setPlatformFocus(campaign?.platformFocus || 'Semua Platform');
    try {
      setResult(normalizeGeneratedCampaigns(campaign?.result));
      setErrorMessage(null);
    } catch {
      setResult(null);
      setErrorMessage('Data kampanye lama tidak lengkap. Silakan buat ulang skrip baru.');
    }
    setWorkspaceTab('cards');
    setSelectedAudienceFilter('ALL');
    setActiveSection('generator');
  };

  const handleDeleteCampaign = (id: string) => {
    setSavedCampaigns((prev) => prev.filter((item) => item.id !== id));
  };

  const visibleTargets =
    selectedAudienceFilter === 'ALL'
      ? targetCampaigns.map((item, idx) => ({ item, idx }))
      : targetCampaigns
          .map((item, idx) => ({ item, idx }))
          .filter(({ item }) => item.target_audience === selectedAudienceFilter);

  const handleRequestOpenWorkspace = () => {
    if (!session) {
      try {
        sessionStorage.setItem(POST_AUTH_ACTION_KEY, 'workspace');
      } catch {
        // Ignore storage errors
      }
      setShowAuthModal(true);
      return;
    }
    setActiveSection('generator');
    setAppView('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRequestSelectPlan = (plan: PlanType) => {
    if (!session) {
      try {
        sessionStorage.setItem(POST_AUTH_ACTION_KEY, `upgrade_${plan}`);
      } catch {
        // Ignore storage errors
      }
      setShowAuthModal(true);
      return;
    }
    setUpgradeInitialPlan(plan);
    setUpgradeReasonQuota(false);
    setActiveSection('generator');
    setAppView('workspace');
    setShowUpgradeModal(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoLanding = () => {
    setAppView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore network errors on signOut
    }
    setSession(null);
    setSubscriptionNotice(null);
    setShowUpgradeModal(false);
    setAppView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenUpgradeFromHeader = () => {
    setUpgradeInitialPlan('30_days');
    setUpgradeReasonQuota(false);
    setShowUpgradeModal(true);
  };

  const handleSubscriptionActivated = (nextStatus: AccountStatus | null, message: string) => {
    if (nextStatus) {
      setAccountStatus(nextStatus);
    }
    if (session?.user?.id) {
      refreshSubscription(session.user.id);
    }
    setSubscriptionNotice(message);
  };

  const isPaidActive = Boolean(
    accountStatus?.is_subscribed || isSubscriptionActive(accountStatus?.valid_until)
  );
  const validUntilFormatted = accountStatus?.valid_until
    ? formatValidUntilShort(accountStatus.valid_until)
    : '';
  const statusPill = isPaidActive ? (
    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50/90 border border-amber-200/80 text-xs font-semibold text-amber-900 whitespace-nowrap shrink-0 shadow-xs">
      <span>
        {validUntilFormatted
          ? `👑 Paket Aktif (s/d ${validUntilFormatted})`
          : '👑 Paket Aktif'}
      </span>
    </span>
  ) : (
    <div className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-white/85 border border-slate-200/80 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 shadow-xs">
      <span className="tabular-nums">
        ⚡ Sisa Uji Coba: {accountStatus?.free_tokens_left ?? 3}x
      </span>
      <button
        type="button"
        onClick={handleOpenUpgradeFromHeader}
        className="px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200/80 text-amber-900 text-[11px] font-bold transition-colors cursor-pointer active:scale-[0.98]"
      >
        + Upgrade
      </button>
    </div>
  );

  const isAdmin = (session?.user?.email || '').toLowerCase() === ADMIN_EMAIL;

  const handleSaveSiteContent = async (
    nextContent: SiteContent
  ): Promise<{ ok: boolean; message: string }> => {
    if (!isAdmin) {
      return { ok: false, message: 'Hanya akun admin resmi yang dapat mengubah konten.' };
    }
    const res = await upsertSiteContent(nextContent);
    if (res.errorMessage) {
      return { ok: false, message: res.errorMessage };
    }
    setSiteContent(res.content);
    const toast = 'Konten berhasil disimpan dan langsung dipublikasikan!';
    setCmsSuccessToast(toast);
    setTimeout(() => setCmsSuccessToast(null), 4000);
    return { ok: true, message: toast };
  };

  const adminFloatingControls = isAdmin ? (
    <>
      {cmsSuccessToast && (
        <div
          role="status"
          className="fixed top-20 right-4 z-50 max-w-sm bg-emerald-50/95 backdrop-blur-xl border border-emerald-200 rounded-2xl px-4 py-3 shadow-lg flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-emerald-900"
        >
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{cmsSuccessToast}</span>
        </div>
      )}
      <button
        type="button"
        onClick={() => setShowAdminCmsModal(true)}
        className={`fixed left-4 z-40 inline-flex items-center gap-2 px-4 min-h-[44px] text-xs font-semibold text-slate-900 bg-white/90 hover:bg-white backdrop-blur-2xl border border-slate-200/80 shadow-[0_8px_28px_rgba(15,23,42,0.12)] rounded-full active:scale-[0.98] transition-all cursor-pointer ${
          appView === 'workspace' ? 'bottom-24 md:bottom-5' : 'bottom-5'
        }`}
      >
        <span>✏️ Edit Konten</span>
      </button>
      <AdminCmsModal
        isOpen={showAdminCmsModal}
        initialContent={siteContent}
        onClose={() => setShowAdminCmsModal(false)}
        onSave={handleSaveSiteContent}
      />
    </>
  ) : null;

  if (isSuccessRedirect) {
    return (
      <SuccessRedirectPage
        siteContent={siteContent}
        userEmail={session?.user?.email}
        onGoToDashboard={() => {
          window.history.pushState({}, '', '/');
          setIsSuccessRedirect(false);
          setAppView('workspace');
        }}
      />
    );
  }

  if (appView === 'landing') {
    return (
      <>
        <LandingPage
          siteContent={siteContent}
          isAdmin={isAdmin}
          onOpenWorkspace={handleRequestOpenWorkspace}
          onSelectPlan={handleRequestSelectPlan}
        />
        <AuthModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
        />
        {adminFloatingControls}
      </>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col studio-mesh-bg text-slate-900 overflow-x-hidden">
      {/* Subtle Ambient Light Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-36 -left-24 w-[420px] h-[420px] rounded-full bg-amber-100/35 blur-3xl" />
        <div className="absolute top-1/4 -right-28 w-[460px] h-[460px] rounded-full bg-slate-200/45 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-[380px] h-[380px] rounded-full bg-stone-200/40 blur-3xl" />
      </div>

      {/* Top Bar Header */}
      <header className="sticky top-0 z-30 bg-white/75 backdrop-blur-2xl border-b border-white/80 shadow-[0_1px_16px_rgba(15,23,42,0.04)]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zone 1: Back to Landing + Wordmark */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={handleGoLanding}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1.5"
            >
              ← Beranda
            </button>
            <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setActiveSection('generator')}
              className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              KaryaAfiliasi
            </button>
          </div>

          {/* Zone 2: Desktop Nav (Hidden on mobile where Floating Glass Bottom Nav takes over) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveSection('generator')}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'generator'
                  ? 'border-slate-900 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Generator
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('history')}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'history'
                  ? 'border-slate-900 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Riwayat
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('guidelines')}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'guidelines'
                  ? 'border-slate-900 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Anti-Shadowban
            </button>
          </nav>

          {/* Zone 3: Subscription Pill + Primary Action + Keluar */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden lg:flex items-center">{statusPill}</div>
            <button
              type="button"
              onClick={handleNewCampaign}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 min-h-[38px] text-xs font-semibold text-white bg-[#111827] hover:bg-slate-800 active:scale-[0.98] rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Kampanye Baru</span>
              <span className="sm:hidden">Baru</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              title="Keluar dari akun"
              className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white/80 hover:bg-white border border-slate-200/80 active:scale-[0.98] rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Compact Status Pill Row for Mobile/Tablet Header */}
        <div className="lg:hidden max-w-[1400px] mx-auto px-4 sm:px-6 pb-2.5 pt-0.5 flex items-center justify-between gap-2">
          {statusPill}
          {session?.user?.email && (
            <span className="text-[11px] text-slate-500 truncate max-w-[160px]">
              {session.user.email}
            </span>
          )}
        </div>
      </header>

      {/* Main Content (pb-28 on mobile to clear floating bottom nav) */}
      <main
        className={`relative z-10 flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 pt-5 pb-28 md:pt-8 ${
          isAdmin ? 'md:pb-20' : 'md:pb-8'
        }`}
      >
        {subscriptionNotice && (
          <div className="mb-5 bg-emerald-50/90 backdrop-blur-xl border border-emerald-200/80 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-medium text-emerald-950 shadow-xs">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{subscriptionNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setSubscriptionNotice(null)}
              aria-label="Tutup pemberitahuan paket"
              className="p-1 text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {activeSection === 'history' && (
          <div className="max-w-4xl mx-auto">
            <HistoryView
              campaigns={savedCampaigns}
              onLoadCampaign={handleLoadCampaign}
              onDeleteCampaign={handleDeleteCampaign}
            />
          </div>
        )}

        {activeSection === 'guidelines' && (
          <div className="max-w-4xl mx-auto">
            <GuidelinesView />
          </div>
        )}

        {activeSection === 'generator' && (
          <div className="grid grid-cols-1 lg:grid-cols-[390px_1fr] gap-6 items-start">
            {/* Left Sticky Brief Panel */}
            <aside className="lg:sticky lg:top-24 min-w-0">
              <ProductBriefForm
                productName={productName}
                setProductName={setProductName}
                productDetails={productDetails}
                setProductDetails={setProductDetails}
                platformFocus={platformFocus}
                setPlatformFocus={setPlatformFocus}
                availablePersonas={availablePersonas}
                isAutoTarget={isAutoTarget}
                onSelectAutoTarget={handleSelectAutoTarget}
                selectedPersonaIds={selectedPersonaIds}
                onTogglePersona={handleTogglePersona}
                customTargetText={customTargetText}
                onCustomTargetChange={handleCustomTargetChange}
                productImage={productImage}
                onImageSelect={setProductImage}
                onSubmit={handleGenerate}
                isGenerating={isGenerating}
              />
            </aside>

            {/* Right Results Viewport */}
            <section className="min-w-0 flex flex-col gap-5">
              {errorMessage && (
                <div
                  role="alert"
                  className="bg-amber-50/90 backdrop-blur-xl border border-amber-200/80 rounded-2xl p-4 flex items-start gap-3 text-sm text-amber-950 shadow-[0_8px_32px_rgba(15,23,42,0.04)]"
                >
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{errorMessage}</p>
                </div>
              )}

              {isGenerating && (
                <div className="flex flex-col gap-4" aria-busy="true">
                  <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl p-5 flex items-center gap-3.5 shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
                    <span className="inline-block w-4 h-4 border-2 border-[#111827] border-t-transparent rounded-full animate-spin shrink-0" />
                    <p className="text-sm font-medium text-slate-900">
                      {productImage
                        ? 'Sedang memindai foto produk & meracik skrip sesuai karakter pembeli...'
                        : 'Sedang meracik skrip jualan sesuai karakter & usia pembeli...'}
                    </p>
                  </div>
                  <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl p-6 animate-pulse shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
                    <div className="h-5 w-48 bg-slate-200/80 rounded-lg" />
                    <div className="h-3.5 w-full bg-slate-200/60 rounded-lg mt-3" />
                    <div className="h-3.5 w-3/4 bg-slate-200/60 rounded-lg mt-2" />
                  </div>
                  {[1, 2].map((skeleton) => (
                    <div
                      key={skeleton}
                      className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl p-6 animate-pulse shadow-[0_8px_32px_rgba(15,23,42,0.06)]"
                    >
                      <div className="flex items-center justify-between pb-4 border-b border-slate-200/50">
                        <div className="h-5 w-44 bg-slate-200/80 rounded-lg" />
                        <div className="h-10 w-32 bg-slate-200/60 rounded-2xl" />
                      </div>
                      <div className="space-y-3 mt-4">
                        <div className="h-14 w-full bg-slate-200/50 rounded-2xl" />
                        <div className="h-20 w-full bg-slate-200/50 rounded-2xl" />
                        <div className="h-12 w-full bg-slate-200/50 rounded-2xl" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!isGenerating && !activeCampaignGroup && <EmptyWorkspace />}

              {!isGenerating && activeCampaignGroup && result && (
                <ErrorBoundary onReset={() => setResult(null)}>
                  {/* Product Summary Frosted Card */}
                  <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl p-5 sm:p-6 shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/60">
                      <div className="min-w-0">
                        <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight break-words">
                          {activeCampaignGroup?.product_summary?.product_name || 'Produk Pilihan'}
                        </h1>
                        <p className="text-xs text-slate-500 mt-1 tabular-nums">
                          {targetCampaigns.length} segmen target audiens · {platformFocus}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyAllScripts}
                        className="inline-flex items-center justify-center gap-2 px-4 min-h-[48px] text-xs font-semibold text-slate-900 bg-white/80 hover:bg-white border border-slate-200/80 active:scale-[0.98] rounded-2xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                      >
                        {copiedAll ? (
                          <>
                            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>Tersalin!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4 shrink-0" />
                            <span>Salin Semua Skrip</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="pt-4">
                      <span className="inline-block text-xs font-semibold text-amber-800 bg-amber-100/70 px-2.5 py-0.5 rounded-md mb-1.5">
                        Nilai Jual Utama
                      </span>
                      <p className="text-sm sm:text-[15px] text-slate-900 font-medium leading-relaxed">
                        {activeCampaignGroup?.product_summary?.core_selling_point ||
                          'Produk unggulan siap dipromosikan ke berbagai segmen pembeli.'}
                      </p>
                    </div>
                  </div>

                  {/* iOS Segmented Control Bar + Export Actions */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div
                      className="grid grid-cols-3 md:inline-flex items-center gap-1 p-1 bg-slate-900/5 backdrop-blur-md rounded-2xl border border-white/70"
                      role="tablist"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={workspaceTab === 'cards'}
                        onClick={() => setWorkspaceTab('cards')}
                        className={`px-3 min-h-[44px] text-xs font-semibold rounded-xl transition-all whitespace-nowrap truncate cursor-pointer active:scale-[0.98] ${
                          workspaceTab === 'cards'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Kartu Target ({targetCampaigns.length})
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={workspaceTab === 'matrix'}
                        onClick={() => setWorkspaceTab('matrix')}
                        className={`px-3 min-h-[44px] text-xs font-semibold rounded-xl transition-all whitespace-nowrap truncate cursor-pointer active:scale-[0.98] ${
                          workspaceTab === 'matrix'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Cek Aman
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={workspaceTab === 'json'}
                        onClick={() => setWorkspaceTab('json')}
                        className={`px-3 min-h-[44px] text-xs font-semibold rounded-xl transition-all whitespace-nowrap truncate cursor-pointer active:scale-[0.98] ${
                          workspaceTab === 'json'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Simpan Data
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => downloadCampaignJson(result)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[48px] text-xs font-semibold text-slate-800 bg-white/75 backdrop-blur-xl border border-white/80 hover:bg-white active:scale-[0.98] rounded-2xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Unduh .json</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadCampaignCsv(result)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[48px] text-xs font-semibold text-slate-900 bg-amber-50/90 backdrop-blur-xl border border-amber-200/80 hover:bg-amber-100/80 active:scale-[0.98] rounded-2xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                      >
                        <FileSpreadsheet className="w-4 h-4 shrink-0 text-amber-800" />
                        <span>Unduh Excel (.csv)</span>
                      </button>
                    </div>
                  </div>

                  {/* Target Audience iOS Segmented Filter (when > 1 target in Kartu Target view) */}
                  {workspaceTab === 'cards' && targetCampaigns.length > 1 && (
                    <div className="flex items-center gap-1 p-1 bg-slate-900/5 backdrop-blur-md rounded-2xl border border-white/70 overflow-x-auto">
                      <button
                        type="button"
                        onClick={() => setSelectedAudienceFilter('ALL')}
                        className={`px-3.5 min-h-[40px] text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          selectedAudienceFilter === 'ALL'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Semua Target
                      </button>
                      {targetCampaigns.map((target, idx) => {
                        const active = selectedAudienceFilter === target.target_audience;
                        return (
                          <button
                            key={`${target.target_audience}-${idx}`}
                            type="button"
                            onClick={() => setSelectedAudienceFilter(target.target_audience)}
                            className={`px-3.5 min-h-[40px] text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                              active
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {target.target_audience}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {workspaceTab === 'cards' && (
                    <div className="flex flex-col gap-5">
                      {visibleTargets.map(({ item, idx }) => (
                        <PersonaCard
                          key={`${item.target_audience}-${idx}`}
                          campaign={item}
                          index={idx}
                          allCampaigns={targetCampaigns}
                          isRegenerating={regeneratingIndex === idx}
                          onRegenerate={handleRegeneratePersona}
                          onOpenTeleprompter={setTeleprompterCampaign}
                          onApplyHookToScript={handleApplyHookToScript}
                        />
                      ))}
                    </div>
                  )}

                  {workspaceTab === 'matrix' && (
                    <AntiShadowbanMatrix campaigns={targetCampaigns} />
                  )}

                  {workspaceTab === 'json' && <JsonOutputView data={result} />}
                </ErrorBoundary>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Mobile Floating iOS Glass Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi utama ponsel"
        className="md:hidden fixed bottom-4 inset-x-4 z-40 backdrop-blur-2xl bg-white/80 border border-white/80 rounded-full shadow-lg p-1.5 grid grid-cols-3 gap-1"
      >
        <button
          type="button"
          onClick={() => setActiveSection('generator')}
          className={`flex items-center justify-center gap-1.5 min-h-[44px] rounded-full text-xs font-semibold transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer ${
            activeSection === 'generator'
              ? 'bg-[#111827] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5 shrink-0" />
          <span>Buat</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('history')}
          className={`flex items-center justify-center gap-1.5 min-h-[44px] rounded-full text-xs font-semibold transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer ${
            activeSection === 'history'
              ? 'bg-[#111827] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <History className="w-3.5 h-3.5 shrink-0" />
          <span>Tersimpan</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('guidelines')}
          className={`flex items-center justify-center gap-1.5 min-h-[44px] rounded-full text-xs font-semibold transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer ${
            activeSection === 'guidelines'
              ? 'bg-[#111827] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Cek Aman</span>
        </button>
      </nav>

      <TeleprompterModal
        campaign={teleprompterCampaign}
        onClose={() => setTeleprompterCampaign(null)}
      />

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
      />

      <UpgradeModal
        isOpen={showUpgradeModal}
        siteContent={siteContent}
        initialPlan={upgradeInitialPlan}
        reasonQuotaExhausted={upgradeReasonQuota}
        onClose={() => setShowUpgradeModal(false)}
        onActivated={handleSubscriptionActivated}
      />

      {adminFloatingControls}
    </div>
  );
}
