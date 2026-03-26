import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type Store = "steam" | "epic";

type WishlistGameRow = {
  wishlist_id: string;
  price_threshold: number | null;
  added_by: string | null;
  games: GameRow | null;
};

type GameRow = {
  id: string;
  title: string;
  cover_url: string;
  steam_app_id: string | null;
  epic_slug: string | null;
};

type GameWithWishlists = GameRow & {
  wishlist_games: Array<{
    wishlist_id: string;
    price_threshold: number | null;
    added_by: string | null;
  }>;
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fetchSteamPrice(steamAppId: string): Promise<number | null> {
  const res = await fetch(
    `https://store.steampowered.com/api/appdetails?appids=${encodeURIComponent(steamAppId)}&cc=us`,
  );
  if (!res.ok) return null;
  const data = (await res.json()) as Record<
    string,
    { success?: boolean; data?: { price_overview?: { final: number }; is_free?: boolean } }
  >;
  const appData = data[steamAppId];
  if (!appData?.success || !appData.data) return null;
  if (appData.data.is_free) return 0;
  if (appData.data.price_overview) {
    return appData.data.price_overview.final / 100;
  }
  return null;
}

async function loadGamesWithWishlists(): Promise<GameWithWishlists[]> {
  const { data: rows, error } = await supabase
    .from("wishlist_games")
    .select("wishlist_id, price_threshold, added_by, games(id, title, cover_url, steam_app_id, epic_slug)");

  if (error) throw error;

  const typed = rows as WishlistGameRow[] | null;

  const byGame = new Map<string, GameWithWishlists>();

  for (const row of typed ?? []) {
    const g = row.games;
    if (!g) continue;
    let entry = byGame.get(g.id);
    if (!entry) {
      entry = {
        ...g,
        wishlist_games: [],
      };
      byGame.set(g.id, entry);
    }
    entry.wishlist_games.push({
      wishlist_id: row.wishlist_id,
      price_threshold: row.price_threshold,
      added_by: row.added_by,
    });
  }

  return [...byGame.values()];
}

Deno.serve(async () => {
  let refreshed = 0;
  let alertsCreated = 0;

  try {
    const games = await loadGamesWithWishlists();

    for (const game of games) {
      try {
        let price: number | null = null;
        let store: Store = "steam";

        if (game.steam_app_id) {
          price = await fetchSteamPrice(game.steam_app_id);
          store = "steam";
        } else if (game.epic_slug) {
          store = "epic";
          price = null;
        }

        if (price === null) continue;

        const { error: insertErr } = await supabase.from("price_history").insert({
          game_id: game.id,
          store,
          price,
        });
        if (insertErr) throw insertErr;
        refreshed++;

        for (const wg of game.wishlist_games) {
          if (
            wg.price_threshold !== null &&
            price <= wg.price_threshold &&
            wg.added_by
          ) {
            const { error: alertErr } = await supabase.from("price_alerts").insert({
              user_id: wg.added_by,
              game_title: game.title,
              game_cover_url: game.cover_url,
              current_price: price,
              threshold_price: wg.price_threshold,
              store,
            });
            if (alertErr) throw alertErr;
            alertsCreated++;
          }
        }
      } catch (e) {
        console.error(`Failed to refresh price for ${game.title}:`, e);
      }
    }

    return new Response(JSON.stringify({ ok: true, refreshed, alertsCreated }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (e) {
    console.error("refresh-prices failed:", e);
    return new Response(
      JSON.stringify({
        ok: false,
        error: e instanceof Error ? e.message : String(e),
      }),
      { headers: { "Content-Type": "application/json" }, status: 500 },
    );
  }
});
