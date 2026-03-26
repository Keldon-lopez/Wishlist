import { Platform } from "react-native";
import { create } from "zustand";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { UserProfile } from "@/lib/types";

interface AuthState {
  user: UserProfile | null;
  session: Session | null;
  loading: boolean;
  initialized: boolean;

  initialize: () => Promise<void>;
  signUp: (
    email: string,
    password: string,
    username: string
  ) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signInWithOAuth: (provider: "google" | "discord") => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ error: string | null }>;
  fetchProfile: () => Promise<void>;
}

let authListenerInitialized = false;

function parseSessionTokensFromUrl(url: string): {
  access_token: string;
  refresh_token: string;
} | null {
  try {
    const parsed = new URL(url);
    const hash = parsed.hash.replace(/^#/, "");
    if (hash) {
      const p = new URLSearchParams(hash);
      const access_token = p.get("access_token");
      const refresh_token = p.get("refresh_token");
      if (access_token && refresh_token) return { access_token, refresh_token };
    }
    const qp = new URLSearchParams(parsed.search);
    const access_token = qp.get("access_token");
    const refresh_token = qp.get("refresh_token");
    if (access_token && refresh_token) return { access_token, refresh_token };
  } catch {
    return null;
  }
  return null;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  loading: false,
  initialized: false,

  initialize: async () => {
    if (get().initialized) return;
    set({ loading: true });
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      set({ session });
      if (session?.user) {
        await get().fetchProfile();
      } else {
        set({ user: null });
      }

      if (!authListenerInitialized) {
        supabase.auth.onAuthStateChange((_event, session) => {
          set({ session });
          if (session?.user) {
            void get().fetchProfile();
          } else {
            set({ user: null });
          }
        });
        authListenerInitialized = true;
      }
    } catch {
      set({ user: null, session: null });
    } finally {
      set({ loading: false, initialized: true });
    }
  },

  signUp: async (email, password, username) => {
    const trimmed = username.trim();
    if (!trimmed) return { error: "Username is required" };

    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: error.message };

    const user = data.user;
    if (!user) return { error: "Sign up did not return a user" };

    const { error: insertError } = await supabase.from("users").insert({
      id: user.id,
      username: trimmed,
    });

    if (insertError) return { error: insertError.message };
    await get().fetchProfile();
    return { error: null };
  },

  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    await get().fetchProfile();
    return { error: null };
  },

  signInWithOAuth: async (provider) => {
    if (Platform.OS === "web") {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
      return;
    }

    const redirectTo = Linking.createURL("/");
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
        skipBrowserRedirect: true,
      },
    });
    if (error) throw error;
    if (!data.url) return;

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== "success" || !result.url) return;

    const tokens = parseSessionTokensFromUrl(result.url);
    if (!tokens) return;

    const { error: sessionError } = await supabase.auth.setSession(tokens);
    if (sessionError) throw sessionError;
    await get().fetchProfile();
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, session: null });
  },

  updateProfile: async (updates) => {
    const userId = get().session?.user?.id;
    if (!userId) return { error: "Not signed in" };

    const { error } = await supabase.from("users").update(updates).eq("id", userId);
    if (error) return { error: error.message };
    await get().fetchProfile();
    return { error: null };
  },

  fetchProfile: async () => {
    const userId = get().session?.user?.id;
    if (!userId) {
      set({ user: null });
      return;
    }

    const { data, error } = await supabase.from("users").select("*").eq("id", userId).maybeSingle();

    if (error) {
      set({ user: null });
      return;
    }
    set({ user: data as UserProfile | null });
  },
}));
