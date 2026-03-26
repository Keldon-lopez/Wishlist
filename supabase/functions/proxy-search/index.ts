import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    const { target, method, headers, body } = await req.json() as {
      target: string;
      method?: string;
      headers?: Record<string, string>;
      body?: string;
    };

    if (!target) {
      return new Response(JSON.stringify({ error: "Missing target URL" }), {
        status: 400,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const allowedHosts = [
      "store.steampowered.com",
      "graphql.epicgames.com",
      "api.isthereanydeal.com",
    ];
    const url = new URL(target);
    if (!allowedHosts.includes(url.hostname)) {
      return new Response(JSON.stringify({ error: "Host not allowed" }), {
        status: 403,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const upstream = await fetch(target, {
      method: method ?? "GET",
      headers: headers ?? {},
      body: body ?? undefined,
    });

    const data = await upstream.text();

    return new Response(data, {
      status: upstream.status,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }
});
