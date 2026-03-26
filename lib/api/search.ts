import type { GameSearchResult } from "../types";
import { searchSteamGames } from "./steam";
import { searchEpicGames } from "./epic";
import { getSteamGameDetails } from "./steam";
import { getEpicGameDetails } from "./epic";
import { getLowestPrice as getItadLowestPrice } from "./prices";

export async function searchGames(query: string): Promise<GameSearchResult[]> {
  if (!query.trim()) return [];

  const results = await Promise.allSettled([
    searchSteamGames(query),
    searchEpicGames(query),
  ]);

  const steamResults =
    results[0].status === "fulfilled" ? results[0].value : [];
  const epicResults =
    results[1].status === "fulfilled" ? results[1].value : [];

  const merged: GameSearchResult[] = [];
  const maxLen = Math.max(steamResults.length, epicResults.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < steamResults.length) merged.push(steamResults[i]);
    if (i < epicResults.length) merged.push(epicResults[i]);
  }

  return merged;
}

export async function fetchGameDetails(game: GameSearchResult): Promise<{
  description: string;
  screenshots: string[];
  currentPrice: number | null;
}> {
  if (game.store === "steam" && game.steam_app_id) {
    const details = await getSteamGameDetails(game.steam_app_id);
    if (details) {
      return {
        description: details.description,
        screenshots: details.screenshots,
        currentPrice: details.price,
      };
    }
  }

  if (game.store === "epic" && game.epic_slug) {
    const details = await getEpicGameDetails(game.epic_slug);
    if (details) {
      return {
        description: details.description,
        screenshots: details.screenshots,
        currentPrice: details.price,
      };
    }
  }

  return {
    description: game.description ?? "",
    screenshots: [],
    currentPrice: game.price,
  };
}

export async function getLowestPrice(game: GameSearchResult): Promise<number | null> {
  return getItadLowestPrice(game.title);
}
