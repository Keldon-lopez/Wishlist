import { Platform } from "react-native";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "@/constants/config";

const PROXY_FN = `${SUPABASE_URL}/functions/v1/proxy-search`;

export function needsProxy(): boolean {
  return Platform.OS === "web";
}

export async function proxiedFetch(
  target: string,
  init?: RequestInit
): Promise<Response> {
  if (!needsProxy()) {
    return fetch(target, init);
  }

  const res = await fetch(PROXY_FN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({
      target,
      method: init?.method ?? "GET",
      headers: init?.headers ?? {},
      body: init?.body ?? undefined,
    }),
  });

  return res;
}
