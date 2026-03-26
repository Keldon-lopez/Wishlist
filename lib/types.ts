export type Store = "steam" | "epic";

export type WishlistSortOption =
  | "title_asc"
  | "title_desc"
  | "date_added"
  | "date_added_asc"
  | "date_added_desc"
  | "price_asc"
  | "price_desc"
  | "discount";

export interface UserProfile {
  id: string;
  username: string;
  email?: string | null;
  avatar_url?: string | null;
  push_token?: string | null;
  created_at?: string;
}

export interface Wishlist {
  id: string;
  name: string;
  owner_id: string;
  created_at?: string;
  game_count?: number;
}

export interface Game {
  id: string;
  title: string;
  cover_url: string;
  steam_app_id?: string | null;
  epic_slug?: string | null;
  description?: string | null;
}

export interface GameSearchResult {
  id: string;
  title: string;
  cover_url: string;
  steam_app_id?: string | null;
  epic_slug?: string | null;
  description?: string | null;
  store: Store;
  store_id: string;
  price: number | null;
  original_price: number | null;
  discount_percent: number;
}

export interface WishlistGame {
  wishlist_id: string;
  game_id: string;
  added_by?: string | null;
  price_threshold?: number | null;
  added_at?: string;
  created_at?: string;
  current_price?: number | null;
  lowest_price?: number | null;
  title?: string;
  games?: Game | null;
  game?: Game | null;
}

export interface WishlistMember {
  id: string;
  wishlist_id: string;
  user_id: string;
  role: "owner" | "editor";
  invited_at?: string;
  users?: UserProfile | null;
}

export interface PriceHistory {
  id: string;
  game_id: string;
  store: Store;
  price: number;
  recorded_at: string;
}

export interface PriceAlert {
  id: string;
  user_id: string;
  game_title: string;
  game_cover_url: string;
  current_price: number | null;
  threshold_price: number | null;
  store: string | null;
  created_at: string;
  read: boolean;
}
