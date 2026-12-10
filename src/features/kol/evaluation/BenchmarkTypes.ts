export type KOLTier = 'nano' | 'micro' | 'mid' | 'macro' | 'mega' | 'celebrity';
export type KOLNiche = 'beauty' | 'fashion' | 'lifestyle' | 'tech' | 'food' | 'travel' | 'health' | 'gaming' | 'parenting' | 'education' | 'finance' | 'other';

export interface BenchmarkConfig {
  id: string;
  tier: KOLTier;
  niche: KOLNiche;
  platform: 'instagram' | 'tiktok' | 'youtube' | 'twitter' | 'facebook';
  targets: {
    views: number;
    er: number;
    cpv: number;
    cpe: number;
    on_time: number;
    revision: number;
    quality: number;
    communication: number;
  };
  weights: {
    views: number;
    er: number;
    cpv: number;
    cpe: number;
    on_time: number;
    revision: number;
    quality: number;
    communication: number;
  };
  effective_period: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface KOLConfig {
  id: string;
  name: string;
  tier: KOLTier;
  niche: KOLNiche;
  platform: 'instagram' | 'tiktok' | 'youtube' | 'twitter' | 'facebook';
  handle: string;
  followers: number;
  engagement_rate: number;
  avg_views: number;
  avg_likes: number;
  avg_comments: number;
  avg_shares: number;
  avg_saves: number;
  rate_card_fee: number;
  rate_card_cpv: number;
  rate_card_cpe: number;
  city: string;
  gender: 'male' | 'female' | 'mixed';
  age_group: '13-17' | '18-24' | '25-34' | '35-44' | '45-54' | '55+';
  compliance_status: 'compliant' | 'warning' | 'violation';
  last_collaboration: string | null;
  total_collaborations: number;
  created_at: string;
  updated_at: string;
}
