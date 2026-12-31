import { createClient } from "@supabase/supabase-js";
export const midnight = Date.parse("2027-01-01T00:00:00+05:30");
export function database() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (url, options) =>
          fetch(url, {
            ...options,
            cache: "no-store",
            signal: AbortSignal.timeout(10000),
          }),
      },
    },
  );
}
