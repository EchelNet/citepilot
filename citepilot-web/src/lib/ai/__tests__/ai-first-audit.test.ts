import { describe, expect, it, vi } from "vitest";

vi.mock("../llm", () => ({
  callGeminiValidated: vi.fn(async () => ({
    citations: [
      {
        raw_text: "(Smith, 2020)",
        paragraph_index: 0,
        char_start: 5,
        char_end: 18,
        context: "",
        extracted_authors: ["Smith"],
        extracted_year: 2020,
        citation_type: "parenthetical",
      },
    ],
    references: [{ raw_entry: "Smith (2020). Title." }],
    matches: [{ citation_raw_text: "(Smith, 2020)" }],
    style_warnings: [],
    uncited_claims: [],
  })),
  callGemini: vi.fn(async () => "{}"),
  mapWithConcurrency: async <T, R>(
    items: T[],
    _limit: number,
    fn: (item: T) => Promise<R>,
  ) => Promise.allSettled(items.map((item) => fn(item))),
}));

import {
  AI_FIRST_CHUNK_CHARS,
  chunkManuscript,
  guardCitationSpans,
  runAiFirstAuditShadow,
  salvageAiFirstResponse,
} from "../ai-first-audit";
import { resolveAuditEngine } from "../config";
import { GOLDEN_CASES, scoreGoldenCase, scoreGoldenSet } from "../golden-eval";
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

  it("accepts legacy, shadow, and ai-first case-insensitively", () => {
    expect(resolveAuditEngine("legacy")).toBe("legacy");
    expect(resolveAuditEngine("shadow")).toBe("shadow");
    expect(resolveAuditEngine(" AI-FIRST ")).toBe("ai-first");
  });
});

describe("audit-v1 prompt and schema", () => {
  it("builds a chunk-aware prompt with style, body, and references", () => {
    expect(AUDIT_PROMPT_VERSION).toBe("audit-v1");
    const prompt = buildAiFirstAuditPrompt({
      bodyText: "Body (Smith, 2020).",
      referencesText: "Smith (2020). Title.",
      citationStyle: "APA 7th",
      chunkIndex: 1,
      chunkTotal: 3,
    });
    expect(prompt).toContain("APA 7th");
    expect(prompt).toContain("chunk 2 of 3");
    expect(prompt).toContain("uncited_claims");
    expect(prompt).toContain("Smith (2020). Title.");
  });

  it("defaults every response section to an empty array", () => {
    const parsed = AiFirstAuditResponseSchema.parse({});
    expect(parsed.citations).toEqual([]);
    expect(parsed.references).toEqual([]);
    expect(parsed.matches).toEqual([]);
    expect(parsed.style_warnings).toEqual([]);
    expect(parsed.uncited_claims).toEqual([]);
  });
});

describe("chunkManuscript", () => {
  it("chunks on paragraph boundaries at about 35k chars with offsets", () => {
    const paragraph = "x".repeat(20000);
    const body = [paragraph, paragraph, paragraph].join("\n\n");
    const chunks = chunkManuscript(body);
    expect(AI_FIRST_CHUNK_CHARS).toBe(35000);
    expect(chunks.length).toBe(3);
    for (const chunk of chunks) {
      expect(chunk.text.length).toBeLessThanOrEqual(AI_FIRST_CHUNK_CHARS);
    }
    expect(chunks[1].charOffset).toBe(20002);
    expect(chunks[1].paragraphOffset).toBe(1);
    expect(chunks[2].paragraphOffset).toBe(2);
  });

  it("hard-splits a single oversized paragraph", () => {
    const chunks = chunkManuscript("y".repeat(80000));
    expect(chunks.length).toBe(3);
    expect(chunks[1].charOffset).toBe(35000);
  });
});

describe("guardCitationSpans", () => {
  const body = "Text (Smith, 2020) more text.";
  const chunk = { text: body, charOffset: 0, paragraphOffset: 0, index: 0 };
  const base = {
    context: "",
    extracted_authors: ["Smith"],
    extracted_year: 2020,
    citation_type: "parenthetical",
  };

  it("keeps verified spans, repairs wrong spans, drops invented citations", () => {
    const { kept, dropped } = guardCitationSpans(
      [
        { ...base, raw_text: "(Smith, 2020)", paragraph_index: 0, char_start: 5, char_end: 18 },
        { ...base, raw_text: "(Smith, 2020)", paragraph_index: 0, char_start: 0, char_end: 4 },
        { ...base, raw_text: "(Ghost, 1999)", paragraph_index: 0, char_start: 0, char_end: 13 },
      ] as never,
      body,
      chunk,
    );
    expect(kept.length).toBe(2);
    expect(dropped).toBe(1);
    expect(kept[1].char_start).toBe(5);
    expect(kept[1].char_end).toBe(18);
  });
});

describe("salvageAiFirstResponse", () => {
  it("keeps valid items and drops invalid ones from raw JSON", () => {
    const salvaged = salvageAiFirstResponse(
      'Here is the audit: {"citations":[{"raw_text":"(Smith, 2020)"},{"raw_text":123}],"references":[{"raw_entry":"Smith (2020)."}]}',
    );
    expect(salvaged).not.toBeNull();
    expect(salvaged?.response.citations.length).toBe(1);
    expect(salvaged?.response.references.length).toBe(1);
    expect(salvaged?.droppedItems).toBe(1);
  });

  it("returns null when nothing can be salvaged", () => {
    expect(salvageAiFirstResponse("no json here")).toBeNull();
  });
});

describe("runAiFirstAuditShadow", () => {
  it("compares AI-first counts with legacy counts in shadow mode", async () => {
    const summary = await runAiFirstAuditShadow({
      bodyText: "Text (Smith, 2020) more.",
      referencesText: "Smith (2020). Title.",
      citationStyle: "APA 7th",
      deadline: Date.now() + 60000,
      legacyCounts,
    });
    expect(summary.status).toBe("completed");
    expect(summary.primary_engine).toBe("legacy");
    expect(summary.chunks).toBe(1);
    expect(summary.dropped_spans).toBe(0);
    expect(summary.ai_first_counts).toEqual(legacyCounts);
    expect(summary.deltas).toEqual({
      citations: 0,
      references: 0,
      matches: 0,
      style_warnings: 0,
      uncited_claims: 0,
    });
  });

  it("skips when the deadline is too close", async () => {
    const summary = await runAiFirstAuditShadow({
      bodyText: "Text.",
      referencesText: "",
      citationStyle: "APA 7th",
      deadline: Date.now() + 1000,
      legacyCounts,
    });
    expect(summary.status).toBe("skipped");
  });
});

describe("golden eval", () => {
  it("scores exact expected counts as a pass", () => {
    for (const goldenCase of GOLDEN_CASES) {
      const score = scoreGoldenCase(goldenCase, goldenCase.expected);
      expect(score.passed).toBe(true);
      expect(score.score).toBe(1);
    }
  });

  it("fails cases with missing citations and reports a mean score", () => {
    const result = scoreGoldenSet({});
    expect(result.passed).toBe(false);
    expect(result.meanScore).toBeLessThan(1);
    expect(result.scores.length).toBe(GOLDEN_CASES.length);
  });
});
