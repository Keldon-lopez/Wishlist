import { ITAD_API_BASE, ITAD_API_KEY } from "@/constants/config";
import { proxiedFetch } from "./proxy";

type ItadSearchGame = {
  id?: string;
  title?: string;
  type?: string;
};

type ItadHistoryLowEntry = {
  id?: string;
  low?: {
    price?: { amount?: number; currency?: string };
  };
};

type ItadPriceDeal = {
  shop?: { name?: string };
  price?: { amount?: number };
  url?: string;
};

type ItadPricesEntry = {
  id?: string;
  deals?: ItadPriceDeal[];
};

function itadQueryKey(): string {
  const key = ITAD_API_KEY.trim();
  return key ? `key=${encodeURIComponent(key)}` : "";
}

async function findFirstGameId(title: string): Promise<string | null> {
  const key = itadQueryKey();
  if (!key) return null;

  try {
    const url = `${ITAD_API_BASE}/games/search/v1?${key}&title=${encodeURIComponent(
      title.trim()
    )}&results=10`;
    const res = await proxiedFetch(url);
    if (!res.ok) return null;

    const list = (await res.json()) as ItadSearchGame[];
    if (!Array.isArray(list) || !list.length) return null;

    const game = list.find((g) => g.type === "game") ?? list[0];
    return game?.id ?? null;
  } catch {
    return null;
  }
}

export async function getLowestPrice(gameTitle: string): Promise<number | null> {
  const key = itadQueryKey();
  if (!key) return null;

  try {
    const gameId = await findFirstGameId(gameTitle);
    if (!gameId) return null;

    const url = `${ITAD_API_BASE}/games/historylow/v1?${key}&country=US`;
    const res = await proxiedFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify([gameId]),
    });

    if (!res.ok) return null;

    const rows = (await res.json()) as ItadHistoryLowEntry[];
    const row = Array.isArray(rows) ? rows[0] : null;
    const amount = row?.low?.price?.amount;
    return typeof amount === "number" && !Number.isNaN(amount) ? amount : null;
  } catch {
    return null;
  }
}

export async function getCurrentDeals(
  gameTitle: string
): Promise<{ store: string; price: number; url: string }[]> {
  const key = itadQueryKey();
  if (!key) return [];

  try {
    const gameId = await findFirstGameId(gameTitle);
    if (!gameId) return [];

    const url = `${ITAD_API_BASE}/games/prices/v3?${key}&country=US`;
    const res = await proxiedFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify([gameId]),
    });

    if (!res.ok) return [];

    const rows = (await res.json()) as ItadPricesEntry[];
    const row = Array.isArray(rows) ? rows[0] : null;
    const deals = row?.deals ?? [];
    if (!Array.isArray(deals)) return [];

    return deals
      .map((d) => {
        const store = d.shop?.name ?? "";
        const price = d.price?.amount;
        const dealUrl = d.url ?? "";
        if (typeof price !== "number" || Number.isNaN(price) || !store) {
          return null;
        }
        return { store, price, url: dealUrl };
      })
      .filter((x): x is { store: string; price: number; url: string } => x !== null);
  } catch {
    return [];
  }
}
