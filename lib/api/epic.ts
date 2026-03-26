import { EPIC_GRAPHQL_URL } from "@/constants/config";
import type { GameSearchResult } from "@/lib/types";
import { proxiedFetch } from "./proxy";

const SEARCH_QUERY = `query searchStoreQuery($keywords: String!, $count: Int) {
  Catalog {
    searchStore(keywords: $keywords, count: $count, country: "US", locale: "en-US") {
      elements {
        title
        id
        namespace
        description
        keyImages {
          type
          url
        }
        catalogNs {
          mappings {
            pageSlug
          }
        }
        price(country: "US") {
          totalPrice {
            discountPrice
            originalPrice
            discount
            currencyCode
            fmtPrice(locale: "en-US") {
              originalPrice
              discountPrice
            }
          }
        }
      }
    }
  }
}`;

type EpicKeyImage = { type?: string; url?: string };
type EpicSearchElement = {
  title?: string;
  id?: string;
  namespace?: string;
  description?: string;
  keyImages?: EpicKeyImage[];
  catalogNs?: { mappings?: { pageSlug?: string }[] };
  price?: {
    totalPrice?: {
      discountPrice?: number;
      originalPrice?: number;
      discount?: number;
      currencyCode?: string;
    };
  };
};

type EpicSearchResponse = {
  data?: {
    Catalog?: {
      searchStore?: { elements?: EpicSearchElement[] | null } | null;
    } | null;
  };
  errors?: { message?: string }[];
};

function pickCoverUrl(images: EpicKeyImage[] | undefined): string {
  if (!images?.length) return "";
  const preferred = ["Thumbnail", "DieselStoreFrontWide", "OfferImageWide"];
  for (const t of preferred) {
    const hit = images.find((i) => i.type === t && i.url);
    if (hit?.url) return hit.url;
  }
  return images.find((i) => i.url)?.url ?? "";
}

function epicPriceToUsd(totalPrice: EpicSearchElement["price"]): {
  price: number | null;
  original: number | null;
  discount: number;
} {
  const tp = totalPrice?.totalPrice;
  if (!tp) return { price: null, original: null, discount: 0 };

  const toUsd = (n: number | undefined) =>
    n == null || Number.isNaN(n) ? null : n / 100;

  const price = toUsd(tp.discountPrice);
  const original = toUsd(tp.originalPrice);
  let discount = 0;
  if (typeof tp.discount === "number" && !Number.isNaN(tp.discount)) {
    discount = Math.round(tp.discount);
  } else if (
    original != null &&
    price != null &&
    original > 0 &&
    original > price
  ) {
    discount = Math.round((1 - price / original) * 100);
  }

  return { price, original, discount };
}

export async function searchEpicGames(
  query: string
): Promise<GameSearchResult[]> {
  const q = query.trim();
  if (!q) return [];

  try {
    const res = await proxiedFetch(EPIC_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: SEARCH_QUERY,
        variables: { keywords: q, count: 25 },
      }),
    });

    if (!res.ok) return [];

    const json = (await res.json()) as EpicSearchResponse;
    if (json.errors?.length) return [];

    const elements = json.data?.Catalog?.searchStore?.elements ?? [];

    return elements
      .filter((el) => el.title && el.id)
      .map((el) => {
        const mappings = el.catalogNs?.mappings ?? [];
        const pageSlug =
          mappings.find((m) => m.pageSlug?.length)?.pageSlug ?? String(el.id);
        const { price, original, discount } = epicPriceToUsd(el.price);

        return {
          id: `epic-${el.id}`,
          title: el.title as string,
          cover_url: pickCoverUrl(el.keyImages),
          store: "epic" as const,
          store_id: pageSlug,
          steam_app_id: null,
          epic_slug: pageSlug,
          price,
          original_price: original,
          discount_percent: discount,
        };
      });
  } catch {
    return [];
  }
}

export async function getEpicGameDetails(slug: string): Promise<{
  description: string;
  screenshots: string[];
  price: number | null;
  name: string;
} | null> {
  const s = slug.trim();
  if (!s) return null;

  try {
    const res = await proxiedFetch(EPIC_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: SEARCH_QUERY,
        variables: { keywords: s, count: 50 },
      }),
    });

    if (!res.ok) return null;

    const json = (await res.json()) as EpicSearchResponse;
    if (json.errors?.length) return null;

    const elements = json.data?.Catalog?.searchStore?.elements ?? [];
    const normalized = s.toLowerCase();
    const match =
      elements.find((el) =>
        el.catalogNs?.mappings?.some(
          (m) => m.pageSlug?.toLowerCase() === normalized
        )
      ) ?? elements[0];

    if (!match?.title) return null;

    const name = match.title;
    const description = (match.description ?? "").replace(/<[^>]+>/g, " ").trim();
    const keyUrls = (match.keyImages ?? [])
      .map((k) => k.url)
      .filter((u): u is string => Boolean(u));
    const screenshots = keyUrls.length ? keyUrls : [];

    const { price } = epicPriceToUsd(match.price);

    return {
      description,
      screenshots,
      price,
      name,
    };
  } catch {
    return null;
  }
}
