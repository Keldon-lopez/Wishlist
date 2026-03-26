import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

type ThemeMode = "dark" | "light";

const STORAGE_KEY = "theme-mode";

interface ThemeState {
  mode: ThemeMode;
  initialized: boolean;
  toggle: () => void;
  setMode: (mode: ThemeMode) => void;
  initialize: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: "dark",
  initialized: false,

  initialize: async () => {
    if (get().initialized) return;
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored === "light" || stored === "dark") {
        set({ mode: stored, initialized: true });
        return;
      }
    } catch {
      // keep default
    }
    set({ initialized: true });
  },

  toggle: () => {
    const next: ThemeMode = get().mode === "dark" ? "light" : "dark";
    set({ mode: next });
    void AsyncStorage.setItem(STORAGE_KEY, next);
  },

  setMode: (mode) => {
    set({ mode });
    void AsyncStorage.setItem(STORAGE_KEY, mode);
  },
}));
