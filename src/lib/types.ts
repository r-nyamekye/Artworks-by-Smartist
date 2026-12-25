export interface BlogRow {
  id: string;
  _id?: string | null;
  title?: string | null;
  description?: string | null;
  image?: string | null;
  src?: string | null;
  content?: string | null;
  social_post_url?: string | null;
  created_at?: string;
  date?: string;
}

export interface TestimonialRow {
  id: string;
  _id?: string | null;
  name?: string | null;
  author_name?: string | null;
  role?: string | null;
  author_email?: string | null;
  text?: string | null;
  content?: string | null;
  status?: string | null;
  approved?: boolean | null;
  social_post_url?: string | null;
  created_at?: string;
}

export interface AchievementRow {
  id: string;
  title: string;
  description?: string | null;
  image?: string | null;
  date?: string | null;
  created_at?: string;
}

export interface AboutPageRow {
  id: string;
  title?: string | null;
  content?: string | null;
  updated_at?: string;
}

export interface PolicyRow {
  id: string;
  slug: string;
  title: string;
  content: string;
  updated_at?: string;
}

export interface TutorialRow {
  id: string;
  _id?: string | null;
  title: string;
  description?: string | null;
  youtube_id: string;
  social_post_url?: string | null;
  created_at: string;
}

export interface ArtworkRow {
  id: string;
  _id?: string | null;
  name: string;
  category?: string | null;
  description?: string | null;
  overview?: string | null;
  price?: number | string | null;
  images?: string[] | null;
  in_stock?: boolean | null;
  social_post_url?: string | null;
  created_at: string;
}

export interface CommissionRow {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  size?: string | null;
  subject?: string | null;
  delivery_method?: string | null;
  description?: string | null;
  image_url?: string | null;
  status?: string | null;
  created_at?: string;
}

export interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  subject?: string | null;
  message: string;
  status?: string | null;
  created_at?: string;
}

export interface SubscriberRow {
  id: string;
  email: string;
  created_at?: string;
  subscribed_at?: string;
}

export function getErrorMessage(err: unknown, fallback = "An error occurred"): string {
  if (err instanceof Error && err.message) return err.message;
  if (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof (err as { message?: unknown }).message === "string"
  ) {
    return (err as { message: string }).message;
  }
  return fallback;
}
