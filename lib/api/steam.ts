import { STEAM_STOREFRONT_BASE } from "@/constants/config";
import type { GameSearchResult } from "@/lib/types";
import { proxiedFetch } from "./proxy";

type SteamStoreSearchItem = {
  type?: string;
  id?: number;
  name?: string;
  tiny_image?: string;
  price?: { currency?: string; initial?: number; final?: number };
};

type SteamStoreSearchResponse = {
  items?: SteamStoreSearchItem[];
};

type SteamAppDetailsData = {
  name?: string;
  short_description?: string;
  detailed_description?: string;
  screenshots?: { path_full?: string }[];
  price_overview?: {
    final?: number;
    initial?: number;
    discount_percent?: number;
  };
  is_free?: boolean;
};

export async function searchSteamGames(
  query: string
): Promise<GameSearchResult[]> {
  const q = query.trim();
  if (!q) return [];

  try {
    const url = `${STEAM_STOREFRONT_BASE}/storesearch/?term=${encodeURIComponent(
      q
    )}&l=english&cc=US`;
    const res = await proxiedFetch(url);
    if (!res.ok) return [];

    const json = (await res.json()) as SteamStoreSearchResponse;
    const items = json.items ?? [];

    return items
      .filter((item) => item.type === "app" && item.id != null && item.name)
      .map((item) => {
        const appId = String(item.id);
        const initial = item.price?.initial;
        const final = item.price?.final;
        const price =
          final != null && item.price?.currency === "USD"
            ? final / 100
            : null;
        const originalPrice =
          initial != null && item.price?.currency === "USD"
            ? initial / 100
            : price;
        let discountPercent = 0;
        if (
          initial != null &&
          final != null &&
          initial > 0 &&
          initial > final
        ) {
          discountPercent = Math.round((1 - final / initial) * 100);
        }

        return {
          id: `steam-${appId}`,
          title: item.name as string,
          cover_url: `https://cdn.akamai.steamstatic.com/steam/apps/${appId}/header.jpg`,
          store: "steam" as const,
          store_id: appId,
          steam_app_id: appId,
          epic_slug: null,
          price,
          original_price: originalPrice,
          discount_percent: discountPercent,
        };
      });
  } catch {
    return [];
  }
}

export async function getSteamGameDetails(appId: string): Promise<{
  description: string;
  screenshots: string[];
  price: number | null;
  name: string;
} | null> {
  try {
    const res = await proxiedFetch(
      `${STEAM_STOREFRONT_BASE}/appdetails?appids=${encodeURIComponent(
        appId
      )}&l=english&cc=US`
    );
    if (!res.ok) return null;

    const json = (await res.json()) as Record<
      string,
      { success?: boolean; data?: SteamAppDetailsData }
    >;
    const entry = json[appId];
    if (!entry?.success || !entry.data) return null;

    const data = entry.data;
    const name = data.name ?? "";
    const description =
      data.short_description?.trim() ||
      (data.detailed_description
        ? data.detailed_description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")
        : "");

    const screenshots = (data.screenshots ?? [])
      .map((s) => s.path_full)
      .filter((u): u is string => Boolean(u));

    let price: number | null = null;
    if (data.is_free) {
      price = 0;
    } else if (data.price_overview?.final != null) {
      price = data.price_overview.final / 100;
    }

    return { description, screenshots, price, name };
  } catch {
    return null;
  }
}
