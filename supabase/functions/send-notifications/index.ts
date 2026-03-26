import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type AlertRow = {
  id: string;
  game_title: string;
  current_price: number;
  threshold_price: number;
  users: { push_token: string | null } | null;
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

Deno.serve(async () => {
  try {
    const { data: alerts, error } = await supabase
      .from("price_alerts")
      .select("id, game_title, current_price, threshold_price, users!inner(push_token)")
      .eq("read", false);

    if (error) throw error;

    const typed = alerts as AlertRow[] | null;
    const messages = (typed ?? [])
      .filter((a) => a.users?.push_token)
      .map((alert) => ({
        to: alert.users!.push_token!,
        sound: "default" as const,
        title: "Price Drop Alert!",
        body: `${alert.game_title} is now $${alert.current_price} (your target: $${alert.threshold_price})`,
        data: { alertId: alert.id },
      }));

    if (messages.length > 0) {
      for (let i = 0; i < messages.length; i += 100) {
        const chunk = messages.slice(i, i + 100);
        const res = await fetch("https://exp.host/--/api/v2/push/send", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ messages: chunk }),
        });
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Expo push failed: ${res.status} ${text}`);
        }
      }
    }

    return new Response(JSON.stringify({ ok: true, sent: messages.length }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (e) {
    console.error("send-notifications failed:", e);
    return new Response(
      JSON.stringify({
        ok: false,
        error: e instanceof Error ? e.message : String(e),
      }),
      { headers: { "Content-Type": "application/json" }, status: 500 },
    );
  }
});
