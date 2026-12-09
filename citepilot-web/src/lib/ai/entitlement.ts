/** CitePilot audit access follows the signed-in user's Formatly subscription. */
import { FREE_TIER_WORD_LIMIT, countWords } from "@/lib/gating";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type EntitlementTier = "anonymous" | "free" | "student" | "professional" | "institutional";
export interface AuditEntitlement {
  tier: EntitlementTier;
  isPro: boolean;
  wordLimit: number;
}
const FREE: AuditEntitlement = { tier: "free", isPro: false, wordLimit: FREE_TIER_WORD_LIMIT };

export function subscriptionIsCurrent(periodEnd: string, now = Date.now()): boolean {
  const expiry = Date.parse(periodEnd);
  if (!Number.isFinite(expiry)) throw new Error("Formatly subscription has an invalid expiry");
  return expiry > now;
}

export function entitlementForTier(tier: string): AuditEntitlement {
  const normalized = tier.toLowerCase();
  if (["pro", "pro test", "professional", "student"].includes(normalized))
    return { tier: "professional", isPro: true, wordLimit: Infinity };
  if (["business", "enterprise", "institutional"].includes(normalized))
    return { tier: "institutional", isPro: true, wordLimit: Infinity };
  if (normalized === "free") return FREE;
  throw new Error(`Unknown Formatly subscription plan: ${tier}`);
}

export async function resolveAuditEntitlement(): Promise<AuditEntitlement> {
  if (!isSupabaseConfigured) throw new Error("Formatly authentication is not configured");
  const session = await createClient();
  const { data: { user }, error: authError } = await session.auth.getUser();
  if (!user && authError?.name === "AuthSessionMissingError")
    return { ...FREE, tier: "anonymous" };
  if (authError) throw authError;
  if (!user) return { ...FREE, tier: "anonymous" };

  const admin = createAdminClient();
  const { data: subscriptions, error: subscriptionError } = await admin
    .from("subscriptions")
    .select("plan_id, status, current_period_end")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1);
  if (subscriptionError) throw subscriptionError;
  const subscription = subscriptions?.[0];
  if (!subscription) return FREE;
  if (!subscriptionIsCurrent(subscription.current_period_end || "")) return FREE;

  const { data: plan, error: planError } = await admin
    .from("subscription_plans")
    .select("name, is_active")
    .eq("id", subscription.plan_id)
    .single();
  if (planError) throw planError;
  if (!plan) throw new Error("Formatly subscription plan is missing");
  if (plan.is_active !== true) return FREE;
  return entitlementForTier(plan.name);
}

export function checkWordLimit(text: string, entitlement: AuditEntitlement) {
  const wordCount = countWords(text);
  return { allowed: wordCount <= entitlement.wordLimit, wordCount, limit: entitlement.wordLimit };
}
