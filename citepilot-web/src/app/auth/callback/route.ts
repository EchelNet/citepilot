import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function sanitizeNextPath(next: string | null): string {
  if (!next) return "/dashboard";
  // Must be a path-absolute URL starting with "/" but not "//" and must not contain protocol tricks.
  if (!next.startsWith("/")) return "/dashboard";
  if (next.startsWith("//")) return "/dashboard";
  if (next.includes("://") || next.includes("@") || next.includes("\\")) return "/dashboard";
  // Allow only safe characters; block control chars
  if (/[\r\n]/.test(next)) return "/dashboard";
  return next;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = sanitizeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Return user to login page with error param if code exchange fails
  return NextResponse.redirect(`${origin}/auth/login?error=auth_callback_failed`);
}
