export interface SocialPost {
  platform: string;
  author: string;
  text: string;
  date: string;
  sentiment: number;
  likes: number;
  url: string;
}

export interface Article {
  source: string;
  title: string;
  url: string;
  date: string;
  sentiment: number;
  k_act: number;
  description?: string;
}

export interface Indicator {
  id: number;
  name: string;
  score: number;
  why: string;
}

export interface GeoLocation {
  id: number;
  name: string;
  lat: number;
  lon: number;
  base_color: string;
  keywords: string[];
}

export interface KeyTopic {
  id: number;
  name: string;
  keywords: string[];
}

export interface RSSSource {
  id: number;
  name: string;
  rss_url: string;
  website_url: string;
}

export interface SystemConfig {
  baseStability: number;
  sensitivityBase: number;
  minSensitivity: number;
  indicatorScoreBase: number;
  p1Weight: number;
  p2Weight: number;
  p3Weight: number;
  varianceAmp: number;
  lateThresholdDate: string;
  veryLateThresholdDate: string;
  minMentionsForEvent: number;
}

export interface OverviewResponse {
  stability_index: number;
  avg_k_act: number;
  avg_sentiment: number;
  period: { start: string; end: string };
  breakdown: IndexBreakdown;
  stats: {
    total: number;
    positive: number;
    negative: number;
    neutral: number;
    active_sources: number;
  };
  sentiment_structure: { positive: number; neutral: number; negative: number };
  top_sources: { name: string; count: number }[];
  trend: { labels: string[]; media: (number | null)[]; social: (number | null)[] };
}

export interface IndexBreakdown {
  base: number;
  sensitivity: number;
  variance: number;
  p1: number;
  p2: number;
  p3: number;
  p4: number;
  avg_sentiment: number;
  avg_k_act: number;
  final_index: number;
  social_analysis: SocialAnalysis;
}

export interface SocialAnalysis {
  gini_media: number;
  gini_social: number;
  topic_similarity: number;
  avg_sent_media: number;
  avg_sent_social: number;
  media_topics: { name: string; count: number }[];
  social_topics: { name: string; count: number }[];
}

export interface GeoEvent {
  id: number;
  name: string;
  lat: number;
  lon: number;
  base_color: string;
  count: number;
  intensity: number;
  last_mention: string;
  articles: { title: string; url: string; source: string; date: string }[];
}

export interface PeriodCompareResult {
  period1: { start: string; end: string; articles: number; avg_media_sentiment: number; avg_social_sentiment: number };
  period2: { start: string; end: string; articles: number; avg_media_sentiment: number; avg_social_sentiment: number };
  diff: { articles: number; media_sentiment: number; social_sentiment: number };
}
