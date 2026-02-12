export type ShortenPayload = {
  original_url: string;
  slug?: string;
  expires_at?: string;
};

export type ShortenResponse = {
  id: number;
  slug: string;
  original_url: string;
  short_url: string;
  expires_at: string | null;
  is_active: boolean;
};

export type StatsResponse = {
  slug: string;
  total_clicks: number;
  by_device: Record<string, number>;
  by_os: Record<string, number>;
  by_browser: Record<string, number>;
};
