import { aiConfig } from "./config";
import { callGeminiValidated } from "./llm";
import {
  AI_FIRST_AUDIT_SYSTEM_PROMPT,
  AUDIT_PROMPT_VERSION,
  buildAiFirstAuditPrompt,
} from "./prompts/audit-v1";
import { AiFirstAuditResponseSchema } from "./schemas";

/**
 * AI-first audit engine, running in shadow mode first.
 *
 * AUDIT_ENGINE defaults to "shadow" (see config.ts): the single-pass
 * AI-first audit runs after the legacy staged pipeline and only its
 * finding counts are compared with the legacy counts. The summary is
 * attached to the pipeline result as shadow_audit; it never changes
 * the legacy findings, status, or checks, and every failure is
 * swallowed into the summary. AUDIT_ENGINE=legacy disables the shadow
 * run. AUDIT_ENGINE=ai-first is reserved for promotion once shadow
 * comparisons look trustworthy; until then it behaves like shadow so
 * the legacy result stays primary.
 */
export interface AuditCounts {
  citations: number;
  references: number;
  matches: number;
  style_warnings: number;
  uncited_claims: number;
}

export interface ShadowAuditInput {
  bodyText: string;
  referencesText: string;
  citationStyle: string;
  deadline: number;
  legacyCounts: AuditCounts;
}

export interface ShadowAuditSummary {
  engine: string;
  primary_engine: string;
  prompt_version: string;
  status: "completed" | "skipped" | "failed";
  reason: string | null;
  truncated: boolean;
  legacy_counts: AuditCounts;
  ai_first_counts: AuditCounts | null;
  deltas: AuditCounts | null;
  duration_ms: number;
}

const MAX_BODY_CHARS = 80000;
const MAX_REFERENCES_CHARS = 20000;
const MIN_REMAINING_MS = 10000;

function deltas(legacy: AuditCounts, aiFirst: AuditCounts): AuditCounts {
  return {
    citations: aiFirst.citations - legacy.citations,
    references: aiFirst.references - legacy.references,
    matches: aiFirst.matches - legacy.matches,
    style_warnings: aiFirst.style_warnings - legacy.style_warnings,
    uncited_claims: aiFirst.uncited_claims - legacy.uncited_claims,
  };
}

export async function runAiFirstAuditShadow(
  input: ShadowAuditInput,
): Promise<ShadowAuditSummary> {
  const startedAt = Date.now();
  const base = {
    engine: aiConfig.auditEngine,
    primary_engine: "legacy",
    prompt_version: AUDIT_PROMPT_VERSION,
    legacy_counts: input.legacyCounts,
  };
  if (aiConfig.auditEngine === "legacy") {
    return {
      ...base,
      status: "skipped",
      reason: "AUDIT_ENGINE=legacy",
      truncated: false,
      ai_first_counts: null,
      deltas: null,
      duration_ms: Date.now() - startedAt,
    };
  }
  if (input.deadline - Date.now() < MIN_REMAINING_MS) {
    return {
      ...base,
      status: "skipped",
      reason: "insufficient time remaining before the analysis deadline",
      truncated: false,
      ai_first_counts: null,
      deltas: null,
      duration_ms: Date.now() - startedAt,
    };
  }
  const truncated =
    input.bodyText.length > MAX_BODY_CHARS ||
    input.referencesText.length > MAX_REFERENCES_CHARS;
  try {
    const prompt = buildAiFirstAuditPrompt({
      bodyText: input.bodyText.slice(0, MAX_BODY_CHARS),
      referencesText: input.referencesText.slice(0, MAX_REFERENCES_CHARS),
      citationStyle: input.citationStyle,
    });
    const result = await callGeminiValidated(
      prompt,
      AI_FIRST_AUDIT_SYSTEM_PROMPT,
      AiFirstAuditResponseSchema,
      { deadline: input.deadline },
    );
    const aiFirstCounts: AuditCounts = {
      citations: result.citations.length,
      references: result.references.length,
      matches: result.matches.length,
      style_warnings: result.style_warnings.length,
      uncited_claims: result.uncited_claims.length,
    };
    return {
      ...base,
      status: "completed",
      reason: null,
      truncated,
      ai_first_counts: aiFirstCounts,
      deltas: deltas(input.legacyCounts, aiFirstCounts),
      duration_ms: Date.now() - startedAt,
    };
  } catch (error) {
    return {
      ...base,
      status: "failed",
      reason:
        error instanceof Error ? error.message.slice(0, 300) : "unknown error",
      truncated,
      ai_first_counts: null,
      deltas: null,
      duration_ms: Date.now() - startedAt,
    };
  }
}
