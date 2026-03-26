import { create } from "zustand";
import type { PriceAlert } from "@/lib/types";
import { supabase } from "@/lib/supabase";

interface NotificationState {
  alerts: PriceAlert[];
  unreadCount: number;
  loading: boolean;

  fetchAlerts: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  clearAll: () => Promise<void>;
  registerPushToken: (token: string) => Promise<void>;
}

function countUnread(alerts: PriceAlert[]): number {
  return alerts.filter((a) => !a.read).length;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  alerts: [],
  unreadCount: 0,
  loading: false,

  fetchAlerts: async () => {
    set({ loading: true });
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        set({ alerts: [], unreadCount: 0, loading: false });
        return;
      }

      const { data, error } = await supabase
        .from("price_alerts")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        set({ alerts: [], unreadCount: 0, loading: false });
        return;
      }

      const alerts = (data ?? []) as PriceAlert[];
      set({ alerts, unreadCount: countUnread(alerts), loading: false });
    } catch {
      set({ alerts: [], unreadCount: 0, loading: false });
    }
  },

  markAsRead: async (id) => {
    const { error } = await supabase.from("price_alerts").update({ read: true }).eq("id", id);
    if (error) return;
    set((state) => {
      const alerts = state.alerts.map((a) => (a.id === id ? { ...a, read: true } : a));
      return { alerts, unreadCount: countUnread(alerts) };
    });
  },

  markAllAsRead: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from("price_alerts")
      .update({ read: true })
      .eq("user_id", user.id)
      .eq("read", false);

    if (error) return;
    set((state) => ({
      alerts: state.alerts.map((a) => ({ ...a, read: true })),
      unreadCount: 0,
    }));
  },

  clearAll: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("price_alerts").delete().eq("user_id", user.id);
    if (error) return;
    set({ alerts: [], unreadCount: 0 });
  },

  registerPushToken: async (token) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("users").update({ push_token: token }).eq("id", user.id);
  },
}));
