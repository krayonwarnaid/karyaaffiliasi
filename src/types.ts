export type PlatformFocus =
  | 'Semua Platform'
  | 'TikTok Shop'
  | 'Shopee Video'
  | 'Instagram Reels'
  | 'YouTube Shorts';

export type PlatformFilter = 'ALL' | 'TikTok' | 'Shopee' | 'Reels' | 'Shorts';

export interface PersonaOption {
  id: string;
  name: string;
  pronounHint: string;
  description: string;
}

export type HookType =
  | 'Problem-Agitate (Curhat Masalah)'
  | 'FOMO / Racun Halus'
  | 'Promo / Urgensi';

export interface HookVariant {
  type: HookType;
  text: string;
}

export interface VideoScriptData {
  estimated_duration_sec: number;
  visual_direction: string;
  on_screen_text: string;
  spoken_narration_full: string;
  teleprompter_lines: string[];
}

export interface PlatformCaptions {
  tiktok_shopee: string;
  instagram_reels: string;
}

export interface TargetCampaign {
  target_audience: string;
  pain_point_angle: string;
  hooks: HookVariant[];
  video_script: VideoScriptData;
  captions: PlatformCaptions;
  pinned_comments: string[];
}

export interface ProductSummaryData {
  product_name: string;
  core_selling_point: string;
}

export interface CampaignOutputItem {
  product_summary: ProductSummaryData;
  campaigns_by_target: TargetCampaign[];
}

export type GeneratedCampaignOutput = CampaignOutputItem[];

export interface SavedCampaign {
  id: string;
  createdAt: string;
  productName: string;
  productDetails: string;
  platformFocus: PlatformFocus;
  result: GeneratedCampaignOutput;
  userEmail?: string | null;
}

export interface GenerateCampaignRequest {
  productName: string;
  productDetails: string;
  platformFocus: PlatformFocus;
  personas: PersonaOption[];
  autoSelectTargets?: boolean;
  productImage?: {
    mimeType: string;
    data: string;
  };
}

export interface RegeneratePersonaRequest {
  productName: string;
  productDetails: string;
  platformFocus: PlatformFocus;
  persona: PersonaOption;
  existingHooks: string[];
  productImage?: {
    mimeType: string;
    data: string;
  };
}

export type PlanType = '15_days' | '30_days';

export interface AccountStatus {
  is_subscribed?: boolean;
  free_tokens_left: number;
  valid_until: string | null;
  plan_type?: string | null;
}

export interface SiteContentFeatureItem {
  title: string;
  description: string;
}

export interface SiteContentFaqItem {
  question: string;
  answer: string;
}

export interface SiteContent {
  hero_image_url?: string;
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
  };
  features: {
    sectionTitle: string;
    sectionSubtitle: string;
    items: [
      SiteContentFeatureItem,
      SiteContentFeatureItem,
      SiteContentFeatureItem,
      SiteContentFeatureItem,
    ];
  };
  pricing: {
    plan15Name: string;
    plan15Price: string;
    plan15Subtitle?: string;
    plan_15_subtitle?: string;
    plan15Features?: string[];
    plan_15_features?: string[];
    plan30Name: string;
    plan30Price: string;
    plan30OriginalPrice: string;
    plan30Subtitle?: string;
    plan_30_subtitle?: string;
    plan30Features?: string[];
    plan_30_features?: string[];
    trialSubtitle?: string;
    trial_subtitle?: string;
    trialFeatures?: string[];
    trial_features?: string[];
    winme_link_15?: string;
    winme_link_30?: string;
  };
  support: {
    whatsappUrl: string;
  };
  about_description?: string;
  trial_subtitle?: string;
  trial_features?: string[];
  plan_15_subtitle?: string;
  plan_15_features?: string[];
  plan_30_subtitle?: string;
  plan_30_features?: string[];
  winme_link_15?: string;
  winme_link_30?: string;
  faqs?: SiteContentFaqItem[];
}

