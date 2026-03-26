import { create } from "zustand";
import type { GameSearchResult } from "@/lib/types";
import { searchGames, getLowestPrice, fetchGameDetails as fetchRemoteGameDetails } from "@/lib/api/search";

interface GameState {
  searchResults: GameSearchResult[];
  searchQuery: string;
  searching: boolean;
  selectedGame: GameSearchResult | null;
  gameDetails: {
    description: string;
    screenshots: string[];
    currentPrice: number | null;
    lowestPrice: number | null;
  } | null;
  detailsLoading: boolean;

  search: (query: string) => Promise<void>;
  clearSearch: () => void;
  selectGame: (game: GameSearchResult) => void;
  fetchGameDetails: (game: GameSearchResult) => Promise<void>;
  clearSelection: () => void;
}

export const useGameStore = create<GameState>((set) => ({
  searchResults: [],
  searchQuery: "",
  searching: false,
  selectedGame: null,
  gameDetails: null,
  detailsLoading: false,

  search: async (query) => {
    const q = query.trim();
    set({ searchQuery: query, searching: true });
    if (!q) {
      set({ searchResults: [], searching: false });
      return;
    }
    try {
      const results = await searchGames(q);
      set({ searchResults: results, searching: false });
    } catch {
      set({ searchResults: [], searching: false });
    }
  },

  clearSearch: () => {
    set({ searchResults: [], searchQuery: "", searching: false });
  },

  selectGame: (game) => {
    set({ selectedGame: game });
  },

  fetchGameDetails: async (game) => {
    set({ detailsLoading: true, selectedGame: game, gameDetails: null });
    try {
      const [details, lowestPrice] = await Promise.all([
        fetchRemoteGameDetails(game),
        getLowestPrice(game),
      ]);
      set({
        gameDetails: {
          description: details.description,
          screenshots: details.screenshots,
          currentPrice: details.currentPrice,
          lowestPrice,
        },
        detailsLoading: false,
      });
    } catch {
      set({ gameDetails: null, detailsLoading: false });
    }
  },

  clearSelection: () => {
    set({
      selectedGame: null,
      gameDetails: null,
      detailsLoading: false,
    });
  },
}));
