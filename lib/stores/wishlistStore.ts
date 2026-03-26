import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import type {
  Game,
  Wishlist,
  WishlistGame,
  WishlistMember,
  WishlistSortOption,
} from "@/lib/types";

interface WishlistState {
  wishlists: Wishlist[];
  currentWishlist: Wishlist | null;
  wishlistGames: WishlistGame[];
  wishlistMembers: WishlistMember[];
  loading: boolean;
  sortOption: WishlistSortOption;

  fetchWishlists: () => Promise<void>;
  createWishlist: (name: string) => Promise<{ id: string } | null>;
  deleteWishlist: (id: string) => Promise<void>;
  renameWishlist: (id: string, name: string) => Promise<void>;

  fetchWishlistGames: (wishlistId: string) => Promise<void>;
  addGameToWishlist: (
    wishlistId: string,
    game: {
      id: string;
      title: string;
      cover_url: string;
      steam_app_id?: string | null;
      epic_slug?: string | null;
      description?: string;
    },
    priceThreshold?: number
  ) => Promise<void>;
  removeGameFromWishlist: (wishlistId: string, gameId: string) => Promise<void>;
  updatePriceThreshold: (
    wishlistId: string,
    gameId: string,
    threshold: number | null
  ) => Promise<void>;

  fetchWishlistMembers: (wishlistId: string) => Promise<void>;
  inviteMember: (wishlistId: string, usernameOrEmail: string) => Promise<{ error: string | null }>;
  removeMember: (wishlistId: string, userId: string) => Promise<void>;

  setSortOption: (option: WishlistSortOption) => void;
  setCurrentWishlist: (wishlist: Wishlist | null) => void;

  subscribeToWishlist: (wishlistId: string) => () => void;
}

function gameTitle(g: WishlistGame): string {
  return g.game?.title ?? g.games?.title ?? "";
}

function addedAtMs(g: WishlistGame): number {
  const raw = g.added_at ?? g.created_at ?? "";
  const t = raw ? new Date(raw).getTime() : 0;
  return Number.isFinite(t) ? t : 0;
}

export function sortWishlistGames(
  games: WishlistGame[],
  sortOption: WishlistSortOption
): WishlistGame[] {
  const list = [...games];
  switch (sortOption) {
    case "title_asc":
      return list.sort((a, b) =>
        gameTitle(a).localeCompare(gameTitle(b), undefined, { sensitivity: "base" })
      );
    case "title_desc":
      return list.sort((a, b) =>
        gameTitle(b).localeCompare(gameTitle(a), undefined, { sensitivity: "base" })
      );
    case "date_added":
      return list.sort((a, b) => addedAtMs(b) - addedAtMs(a));
    case "date_added_asc":
      return list.sort((a, b) => addedAtMs(a) - addedAtMs(b));
    case "date_added_desc":
      return list.sort((a, b) => addedAtMs(b) - addedAtMs(a));
    case "price_asc":
      return list.sort((a, b) => {
        const pa = a.current_price ?? Infinity;
        const pb = b.current_price ?? Infinity;
        return pa - pb;
      });
    case "price_desc":
      return list.sort((a, b) => {
        const pa = a.current_price ?? -Infinity;
        const pb = b.current_price ?? -Infinity;
        return pb - pa;
      });
    case "discount":
      return list.sort((a, b) => {
        const sa =
          a.current_price != null && a.lowest_price != null
            ? a.current_price - a.lowest_price
            : -Infinity;
        const sb =
          b.current_price != null && b.lowest_price != null
            ? b.current_price - b.lowest_price
            : -Infinity;
        return sb - sa;
      });
    default:
      return list;
  }
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  wishlists: [],
  currentWishlist: null,
  wishlistGames: [],
  wishlistMembers: [],
  loading: false,
  sortOption: "date_added",

  fetchWishlists: async () => {
    set({ loading: true });
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        set({ wishlists: [], loading: false });
        return;
      }

      const { data: owned, error: ownedError } = await supabase
        .from("wishlists")
        .select("*")
        .eq("owner_id", user.id);

      if (ownedError) throw ownedError;

      const { data: memberRows, error: memberError } = await supabase
        .from("wishlist_members")
        .select("wishlist_id")
        .eq("user_id", user.id);

      if (memberError) throw memberError;

      const memberIds = [...new Set((memberRows ?? []).map((r) => r.wishlist_id).filter(Boolean))];
      let memberWishlists: Wishlist[] = [];
      if (memberIds.length > 0) {
        const { data: mw, error: mwError } = await supabase
          .from("wishlists")
          .select("*")
          .in("id", memberIds);
        if (mwError) throw mwError;
        memberWishlists = (mw ?? []) as Wishlist[];
      }

      const byId = new Map<string, Wishlist>();
      for (const w of (owned ?? []) as Wishlist[]) byId.set(w.id, w);
      for (const w of memberWishlists) byId.set(w.id, w);

      set({ wishlists: [...byId.values()], loading: false });
    } catch {
      set({ wishlists: [], loading: false });
    }
  },

  createWishlist: async (name) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from("wishlists")
      .insert({ name: name.trim(), owner_id: user.id })
      .select("id")
      .single();

    if (error || !data) return null;
    await get().fetchWishlists();
    return { id: data.id as string };
  },

  deleteWishlist: async (id) => {
    await supabase.from("wishlists").delete().eq("id", id);
    set((s) => ({
      wishlists: s.wishlists.filter((w) => w.id !== id),
      currentWishlist: s.currentWishlist?.id === id ? null : s.currentWishlist,
      wishlistGames: s.currentWishlist?.id === id ? [] : s.wishlistGames,
      wishlistMembers: s.currentWishlist?.id === id ? [] : s.wishlistMembers,
    }));
  },

  renameWishlist: async (id, name) => {
    await supabase.from("wishlists").update({ name: name.trim() }).eq("id", id);
    set((s) => ({
      wishlists: s.wishlists.map((w) => (w.id === id ? { ...w, name: name.trim() } : w)),
      currentWishlist:
        s.currentWishlist?.id === id
          ? { ...s.currentWishlist, name: name.trim() }
          : s.currentWishlist,
    }));
  },

  fetchWishlistGames: async (wishlistId) => {
    set({ loading: true });
    try {
      const { data, error } = await supabase
        .from("wishlist_games")
        .select("*, games (*)")
        .eq("wishlist_id", wishlistId);

      if (error) throw error;

      const option = get().sortOption;
      const rows = ((data ?? []) as (WishlistGame & { games?: Game | null })[]).map(
        (row) => {
          const { games, ...rest } = row;
          return { ...rest, game: games ?? rest.game ?? undefined };
        }
      );
      set({
        wishlistGames: sortWishlistGames(rows, option),
        loading: false,
      });
    } catch {
      set({ wishlistGames: [], loading: false });
    }
  },

  addGameToWishlist: async (wishlistId, game, priceThreshold) => {
    const { error: gameError } = await supabase.from("games").upsert(
      {
        id: game.id,
        title: game.title,
        cover_url: game.cover_url,
        steam_app_id: game.steam_app_id ?? null,
        epic_slug: game.epic_slug ?? null,
        description: game.description ?? null,
      },
      { onConflict: "id" }
    );

    if (gameError) return;

    const { error: wgError } = await supabase.from("wishlist_games").insert({
      wishlist_id: wishlistId,
      game_id: game.id,
      price_threshold: priceThreshold ?? null,
    });

    if (wgError) return;
    await get().fetchWishlistGames(wishlistId);
  },

  removeGameFromWishlist: async (wishlistId, gameId) => {
    await supabase
      .from("wishlist_games")
      .delete()
      .eq("wishlist_id", wishlistId)
      .eq("game_id", gameId);
    await get().fetchWishlistGames(wishlistId);
  },

  updatePriceThreshold: async (wishlistId, gameId, threshold) => {
    await supabase
      .from("wishlist_games")
      .update({ price_threshold: threshold })
      .eq("wishlist_id", wishlistId)
      .eq("game_id", gameId);
    await get().fetchWishlistGames(wishlistId);
  },

  fetchWishlistMembers: async (wishlistId) => {
    const { data, error } = await supabase
      .from("wishlist_members")
      .select("*, users (*)")
      .eq("wishlist_id", wishlistId);

    if (error) {
      set({ wishlistMembers: [] });
      return;
    }
    set({ wishlistMembers: (data ?? []) as WishlistMember[] });
  },

  inviteMember: async (wishlistId, usernameOrEmail) => {
    const raw = usernameOrEmail.trim();
    if (!raw) return { error: "Enter a username or email" };

    const isEmail = raw.includes("@");
    let query = supabase.from("users").select("id").limit(1);

    if (isEmail) {
      query = query.ilike("email", raw);
    } else {
      query = query.eq("username", raw);
    }

    const { data: target, error: findError } = await query.maybeSingle();

    if (findError || !target) return { error: "User not found" };

    const { error } = await supabase.from("wishlist_members").insert({
      wishlist_id: wishlistId,
      user_id: target.id,
      role: "editor",
    });

    if (error) {
      if (error.code === "23505") return { error: "User is already a member" };
      return { error: error.message };
    }

    await get().fetchWishlistMembers(wishlistId);
    return { error: null };
  },

  removeMember: async (wishlistId, userId) => {
    await supabase
      .from("wishlist_members")
      .delete()
      .eq("wishlist_id", wishlistId)
      .eq("user_id", userId);
    await get().fetchWishlistMembers(wishlistId);
  },

  setSortOption: (option) => {
    set((state) => ({
      sortOption: option,
      wishlistGames: sortWishlistGames(state.wishlistGames, option),
    }));
  },

  setCurrentWishlist: (wishlist) => {
    set({ currentWishlist: wishlist });
  },

  subscribeToWishlist: (wishlistId) => {
    const channel = supabase
      .channel(`wishlist_games:${wishlistId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "wishlist_games",
          filter: `wishlist_id=eq.${wishlistId}`,
        },
        () => {
          void get().fetchWishlistGames(wishlistId);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  },
}));
