/**
 * API-key auth + rate limiting.
 *
 * Rate limiting is authoritative in Supabase (`citepilot_consume_rate_limit`).
 * A shared-store failure rejects the request rather than allowing an
 * unenforced audit.
 */
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { aiConfig } from "./config";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

function jsonError(status: number, detail: string): NextResponse {
  return NextResponse.json({ detail }, { status });
}

/** Constant-time string comparison, so a wrong key leaks nothing by timing. */
function safeEqual(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Returns an error response when the request fails API-key auth, else null. */
export function checkAuth(request: Request): NextResponse | null {
  const expected = aiConfig.apiKey;
  if (!expected) return null;

  let provided = "";
  const xApiKey = request.headers.get("x-api-key");
  const authorization = request.headers.get("authorization");
  if (xApiKey && xApiKey.trim()) {
    provided = xApiKey.trim();
  } else if (authorization && authorization.toLowerCase().startsWith("bearer ")) {
    provided = authorization.slice(7).trim();
  }

  if (!safeEqual(provided, expected)) {
    return jsonError(401, "Invalid or missing API key");
  }
  return null;
}

const RATE_WINDOW_SECONDS = 60;

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    (forwarded ? forwarded.split(",")[0].trim() : "") ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function tooManyRequests(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    { detail: "Rate limit exceeded. Please try again shortly." },
    {
      status: 429,
      headers: { "Retry-After": String(Math.max(1, retryAfterSeconds)) },
    }
  );
}

/**
 * Returns an error response when the rate limit is exceeded, else null.
 *
 * The shared counter is consumed first. `serviceRoleKey` is required for that
 * call because the RPC is revoked from anon/authenticated.
 */
export async function checkRateLimit(request: Request): Promise<NextResponse | null> {
  const limit = aiConfig.rateLimitPerMinute;
  if (limit <= 0) return null;

  const ip = clientIp(request);
  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (isSupabaseConfigured && hasServiceRole) {
    try {
      const admin = createAdminClient();
      const { data, error } = await admin.rpc("citepilot_consume_rate_limit", {
        p_key: `analyse:${ip}`,
        p_limit: limit,
        p_window_seconds: RATE_WINDOW_SECONDS,
      });

      if (!error && Array.isArray(data) && data.length > 0) {
        const row = data[0] as {
          allowed?: boolean;
          remaining?: number;
          reset_at?: string;
        };
        if (row.allowed) return null;
        const resetAt = row.reset_at ? new Date(row.reset_at).getTime() : 0;
        const retryAfter = resetAt
          ? Math.ceil((resetAt - Date.now()) / 1000)
          : RATE_WINDOW_SECONDS;
        return tooManyRequests(retryAfter);
      }

      console.error("[rate-limit] Shared limiter unavailable:", error?.message || "no rows returned");
    } catch (err) {
      console.error("[rate-limit] Shared limiter failed:", err);
    }
  }
  return jsonError(503, "Audit rate limiting is unavailable. Please try again shortly.");
}

/** Strips temp paths / truncates error messages before returning them to clients. */
export function sanitizeErrorDetail(error: unknown): string {
  let msg = String(error);
  msg = msg.replace(/[A-Za-z]:\\[^\s]*/g, "[path]");
  msg = msg.replace(/\/tmp\/[^\s]*/g, "[path]");
  if (msg.length > 300) msg = `${msg.slice(0, 300)}…`;
  return msg;
}
