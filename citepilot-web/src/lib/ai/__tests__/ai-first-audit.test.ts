import { describe, expect, it, vi } from "vitest";

vi.mock("../llm", () => ({
  callGeminiValidated: vi.fn(async () => ({
    citations: [{ raw_text: "(Smith, 2020)" }],
    references: [{ raw_entry: "Smith (2020). Title." }],
    matches: [{ citation_raw_text: "(Smith, 2020)" }],
    style_warnings: [],
    uncited_claims: [],
  })),
}));

import { runAiFirstAuditShadow } from "../ai-first-audit";
import { resolveAuditEngine } from "../config";
import {
  AUDIT_PROMPT_VERSION,
  buildAiFirstAuditPrompt,
} from "../prompts/audit-v1";
import { AiFirstAuditResponseSchema } from "../schemas";

const legacyCounts = {
  citations: 1,
  references: 1,
  matches: 1,
  style_warnings: 0,
  uncited_claims: 0,
};

describe("resolveAuditEngine", () => {
  it("defaults to shadow when AUDIT_ENGINE is unset or unknown", () => {
    expect(resolveAuditEngine(undefined)).toBe("shadow");
    expect(resolveAuditEngine("")).toBe("shadow");
    expect(resolveAuditEngine("something-else")).toBe("shadow");
  });

  it("accepts legacy and ai-first, case-insensitively", () => {
    expect(resolveAuditEngine("legacy")).toBe("legacy");
    expect(resolveAuditEngine(" AI-FIRST ")).toBe("ai-first");
    expect(resolveAuditEngine("shadow")).toBe("shadow");
  });
});

describe("audit-v1 prompt", () => {
  it("is versioned and includes style, body, and references", () => {
    expect(AUDIT_PROMPT_VERSION).toBe("audit-v1");
    const prompt = buildAiFirstAuditPrompt({
      bodyText: "Body text (Smith, 2020).",
      referencesText: "Smith (2020). Title.",
      citationStyle: "apa7",
    });
    expect(prompt).toContain("apa7");
    expect(prompt).toContain("Body text (Smith, 2020).");
    expect(prompt).toContain("Smith (2020). Title.");
    expect(prompt).toContain("uncited_claims");
  });
});

describe("AiFirstAuditResponseSchema", () => {
  it("defaults every section to an empty array", () => {
    expect(AiFirstAuditResponseSchema.parse({})).toEqual({
      citations: [],
      references: [],
      matches: [],
      style_warnings: [],
      uncited_claims: [],
    });
  });
});

describe("runAiFirstAuditShadow", () => {
  it("compares AI-first counts with legacy counts in shadow mode", async () => {
    const summary = await runAiFirstAuditShadow({
      bodyText: "Body text (Smith, 2020).",
      referencesText: "Smith (2020). Title.",
      citationStyle: "apa7",
      deadline: Date.now() + 60000,
      legacyCounts,
    });
    expect(summary.engine).toBe("shadow");
    expect(summary.primary_engine).toBe("legacy");
    expect(summary.prompt_version).toBe("audit-v1");
    expect(summary.status).toBe("completed");
    expect(summary.ai_first_counts).toEqual(legacyCounts);
    expect(summary.deltas).toEqual({
      citations: 0,
      references: 0,
      matches: 0,
      style_warnings: 0,
      uncited_claims: 0,
    });
  });

  it("skips instead of failing when the deadline is too close", async () => {
    const summary = await runAiFirstAuditShadow({
      bodyText: "Body",
      referencesText: "References",
      citationStyle: "apa7",
      deadline: Date.now() + 1000,
      legacyCounts,
    });
    expect(summary.status).toBe("skipped");
    expect(summary.ai_first_counts).toBeNull();
  });
});
