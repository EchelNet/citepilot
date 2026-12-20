import { aiConfig } from "./config";
import { callGemini, callGeminiValidated, mapWithConcurrency } from "./llm";
import {
  AI_FIRST_AUDIT_SYSTEM_PROMPT,
  AUDIT_PROMPT_VERSION,
  buildAiFirstAuditPrompt,
} from "./prompts/audit-v1";
import {
  AiFirstAuditResponseSchema,
  CitationMatchItemSchema,
  ExtractedCitationItemSchema,
  ParsedReferenceItemSchema,
  StyleWarningItemSchema,
  UncitedClaimItemSchema,
  type AiFirstAuditResponse,
} from "./schemas";

/**
 * Full AI-first audit engine.
 *
 * AUDIT_ENGINE defaults to "shadow" (see config.ts): the AI-first audit
 * runs after the legacy staged pipeline and only its finding counts are
 * compared with the legacy counts (shadow_audit summary); the legacy
 * result stays primary and every AI-first failure is swallowed into the
 * summary. AUDIT_ENGINE=legacy disables the run entirely.
 * AUDIT_ENGINE=ai-first serves the AI-first findings as primary (see
 * pipeline.ts), falling back to the legacy result when every chunk
 * fails or the deadline leaves no room.
 *
 * The body is audited in ~35k-char chunks on paragraph boundaries,
 * two chunks at a time, each with the full reference list. Citations
 * pass a span guard: a citation is kept only when its span can be
 * verified against the manuscript text (rebased to manuscript
 * offsets, or repaired by locating the exact raw_text); unverifiable
 * citations are dropped rather than served with invented spans. When
 * strict schema validation fails for a chunk, one raw retry is
 * salvaged item-by-item: valid items are kept, invalid items counted
 * and dropped, and truncated JSON is repaired where possible.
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
  chunks: number;
  chunk_failures: number;
  salvaged_chunks: number;
  dropped_spans: number;
  dropped_items: number;
  legacy_counts: AuditCounts;
  ai_first_counts: AuditCounts | null;
  deltas: AuditCounts | null;
  duration_ms: number;
}

export interface AiFirstAuditResult {
  response: AiFirstAuditResponse;
  counts: AuditCounts;
  chunks: number;
  chunkFailures: number;
  salvagedChunks: number;
  droppedSpans: number;
  droppedItems: number;
  truncated: boolean;
}

export const AI_FIRST_CHUNK_CHARS = 35000;
const MAX_REFERENCES_CHARS = 20000;
const MIN_REMAINING_MS = 10000;
const CHUNK_CONCURRENCY = 2;

type CitationItem = AiFirstAuditResponse["citations"][number];

export interface ManuscriptChunk {
  text: string;
  charOffset: number;
  paragraphOffset: number;
  index: number;
}

/** Split the body into <= maxChars chunks on paragraph boundaries. */
export function chunkManuscript(
  bodyText: string,
  maxChars: number = AI_FIRST_CHUNK_CHARS,
): ManuscriptChunk[] {
  const paragraphs = bodyText.split(/\n\s*\n/);
  const chunks: ManuscriptChunk[] = [];
  let current = "";
  let charOffset = 0;
  let paragraphOffset = 0;
  let searchFrom = 0;
  const flush = () => {
    if (!current) return;
    chunks.push({
      text: current,
      charOffset,
      paragraphOffset,
      index: chunks.length,
    });
    current = "";
  };
  paragraphs.forEach((paragraph, paragraphIndex) => {
    const foundAt = bodyText.indexOf(paragraph, searchFrom);
    const paragraphCharOffset = foundAt >= 0 ? foundAt : searchFrom;
    searchFrom = paragraphCharOffset + paragraph.length;
    if (paragraph.length > maxChars) {
      flush();
      for (let start = 0; start < paragraph.length; start += maxChars) {
        chunks.push({
          text: paragraph.slice(start, start + maxChars),
          charOffset: paragraphCharOffset + start,
          paragraphOffset: paragraphIndex,
          index: chunks.length,
        });
      }
      return;
    }
    const joined = current ? `${current}\n\n${paragraph}` : paragraph;
    if (joined.length > maxChars && current) {
      flush();
      current = paragraph;
      charOffset = paragraphCharOffset;
      paragraphOffset = paragraphIndex;
    } else {
      if (!current) {
        charOffset = paragraphCharOffset;
        paragraphOffset = paragraphIndex;
      }
      current = joined;
    }
  });
  flush();
  if (chunks.length === 0) {
    chunks.push({ text: bodyText, charOffset: 0, paragraphOffset: 0, index: 0 });
  }
  return chunks;
}

function normalizeSpanText(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Span guard: keep only citations whose span verifies against the
 * manuscript. Chunk-local spans are rebased by the chunk offsets;
 * a span that does not bound the raw_text is repaired by locating
 * the exact raw_text in the manuscript, and dropped when the
 * raw_text does not occur at all.
 */
export function guardCitationSpans(
  citations: CitationItem[],
  bodyText: string,
  chunk: ManuscriptChunk,
): { kept: CitationItem[]; dropped: number } {
  const kept: CitationItem[] = [];
  let dropped = 0;
  for (const citation of citations) {
    const raw = citation.raw_text?.trim();
    if (!raw) {
      dropped += 1;
      continue;
    }
    const localStart = citation.char_start;
    const localEnd = citation.char_end;
    let start = -1;
    let end = -1;
    if (
      typeof localStart === "number" &&
      typeof localEnd === "number" &&
      localStart >= 0 &&
      localEnd > localStart &&
      chunk.charOffset + localEnd <= bodyText.length
    ) {
      const slice = bodyText.slice(
        chunk.charOffset + localStart,
        chunk.charOffset + localEnd,
      );
      if (
        normalizeSpanText(slice) === normalizeSpanText(raw) ||
        normalizeSpanText(slice).includes(normalizeSpanText(raw))
      ) {
        start = chunk.charOffset + localStart;
        end = chunk.charOffset + localEnd;
      }
    }
    if (start < 0) {
      const foundAt = bodyText.indexOf(raw, chunk.charOffset);
      const fallbackAt = foundAt >= 0 ? foundAt : bodyText.indexOf(raw);
      if (fallbackAt < 0) {
        dropped += 1;
        continue;
      }
      start = fallbackAt;
      end = fallbackAt + raw.length;
    }
    kept.push({
      ...citation,
      char_start: start,
      char_end: end,
      paragraph_index:
        typeof citation.paragraph_index === "number"
          ? chunk.paragraphOffset + citation.paragraph_index
          : citation.paragraph_index,
    });
  }
  return { kept, dropped };
}

function extractJsonObject(raw: string): string | null {
  const start = raw.indexOf("{");
  if (start < 0) return null;
  const end = raw.lastIndexOf("}");
  return end > start ? raw.slice(start, end + 1) : raw.slice(start);
}

function repairJson(candidate: string): string {
  let repaired = candidate.replace(/,\s*([}\]])/g, "$1");
  const opens = (repaired.match(/[{[]/g) ?? []).length;
  const closes = (repaired.match(/[}\]]/g) ?? []).length;
  for (let i = closes; i < opens; i += 1) {
    repaired += repaired.trimEnd().endsWith("[") ? "]" : "}";
  }
  return repaired;
}

/**
 * Salvage a raw model response item-by-item: parse (repairing
 * truncated JSON where possible), keep schema-valid items per
 * section, and count the invalid ones dropped.
 */
export function salvageAiFirstResponse(raw: string): {
  response: AiFirstAuditResponse;
  droppedItems: number;
} | null {
  const candidate = extractJsonObject(raw);
  if (!candidate) return null;
  let parsed: unknown = null;
  for (const attempt of [candidate, repairJson(candidate)]) {
    try {
      parsed = JSON.parse(attempt);
      break;
    } catch {
      parsed = null;
    }
  }
  if (!parsed || typeof parsed !== "object") return null;
  const record = parsed as Record<string, unknown>;
  let droppedItems = 0;
  const salvageSection = <T,>(
    value: unknown,
    schema: { safeParse: (item: unknown) => { success: boolean; data?: T } },
  ): T[] => {
    if (!Array.isArray(value)) return [];
    const items: T[] = [];
    for (const item of value) {
      const result = schema.safeParse(item);
      if (result.success && result.data !== undefined) items.push(result.data);
      else droppedItems += 1;
    }
    return items;
  };
  const response: AiFirstAuditResponse = {
    citations: salvageSection(record.citations, ExtractedCitationItemSchema),
    references: salvageSection(record.references, ParsedReferenceItemSchema),
    matches: salvageSection(record.matches, CitationMatchItemSchema),
    style_warnings: salvageSection(record.style_warnings, StyleWarningItemSchema),
    uncited_claims: salvageSection(record.uncited_claims, UncitedClaimItemSchema),
  };
  const total =
    response.citations.length +
    response.references.length +
    response.matches.length +
    response.style_warnings.length +
    response.uncited_claims.length;
  if (total === 0 && droppedItems > 0) return null;
  return { response, droppedItems };
}

function countsOf(response: AiFirstAuditResponse): AuditCounts {
  return {
    citations: response.citations.length,
    references: response.references.length,
    matches: response.matches.length,
    style_warnings: response.style_warnings.length,
    uncited_claims: response.uncited_claims.length,
  };
}

function dedupeBy<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const value = key(item);
    if (seen.has(value)) return false;
    seen.add(value);
    return true;
  });
}

interface ChunkOutcome {
  response: AiFirstAuditResponse;
  salvaged: boolean;
  droppedSpans: number;
  droppedItems: number;
}

async function auditChunk(
  chunk: ManuscriptChunk,
  chunkTotal: number,
  input: Omit<ShadowAuditInput, "legacyCounts">,
  referencesText: string,
): Promise<ChunkOutcome> {
  const prompt = buildAiFirstAuditPrompt({
    bodyText: chunk.text,
    referencesText,
    citationStyle: input.citationStyle,
    chunkIndex: chunk.index,
    chunkTotal,
  });
  let response: AiFirstAuditResponse;
  let salvaged = false;
  let droppedItems = 0;
  try {
    response = await callGeminiValidated(
      prompt,
      AI_FIRST_AUDIT_SYSTEM_PROMPT,
      AiFirstAuditResponseSchema,
      { deadline: input.deadline },
    );
  } catch (strictError) {
    const raw = await callGemini(
      prompt,
      AI_FIRST_AUDIT_SYSTEM_PROMPT,
      input.deadline,
    );
    const salvagedResponse = salvageAiFirstResponse(raw);
    if (!salvagedResponse) throw strictError;
    response = salvagedResponse.response;
    droppedItems = salvagedResponse.droppedItems;
    salvaged = true;
  }
  const guarded = guardCitationSpans(response.citations, input.bodyText, chunk);
  const uncited = response.uncited_claims.map((claim) => ({
    ...claim,
    paragraph_index:
      typeof claim.paragraph_index === "number"
        ? chunk.paragraphOffset + claim.paragraph_index
        : claim.paragraph_index,
  }));
  return {
    response: { ...response, citations: guarded.kept, uncited_claims: uncited },
    salvaged,
    droppedSpans: guarded.dropped,
    droppedItems,
  };
}

/** Run the chunked AI-first audit; throws only when every chunk fails. */
export async function runAiFirstAudit(
  input: Omit<ShadowAuditInput, "legacyCounts">,
): Promise<AiFirstAuditResult> {
  const chunks = chunkManuscript(input.bodyText);
  const referencesText = input.referencesText.slice(0, MAX_REFERENCES_CHARS);
  const truncated = input.referencesText.length > MAX_REFERENCES_CHARS;
  const settled = await mapWithConcurrency(chunks, CHUNK_CONCURRENCY, (chunk) =>
    auditChunk(chunk, chunks.length, input, referencesText),
  );
  const outcomes: ChunkOutcome[] = [];
  let firstError: unknown = null;
  for (const result of settled) {
    if (result.status === "fulfilled") outcomes.push(result.value);
    else if (firstError === null) firstError = result.reason;
  }
  if (outcomes.length === 0) {
    throw firstError instanceof Error
      ? firstError
      : new Error("AI-first audit failed for every chunk");
  }
  const merged: AiFirstAuditResponse = {
    citations: dedupeBy(
      outcomes.flatMap((outcome) => outcome.response.citations),
      (citation) => `${citation.char_start}:${citation.char_end}:${citation.raw_text}`,
    ),
    references: dedupeBy(
      outcomes.flatMap((outcome) => outcome.response.references),
      (reference) => normalizeSpanText(reference.raw_entry ?? ""),
    ),
    matches: dedupeBy(
      outcomes.flatMap((outcome) => outcome.response.matches),
      (match) =>
        `${match.citation_raw_text}:${match.matched_reference_index ?? "none"}`,
    ),
    style_warnings: dedupeBy(
      outcomes.flatMap((outcome) => outcome.response.style_warnings),
      (warning) => `${warning.code}:${warning.target_text}`,
    ),
    uncited_claims: dedupeBy(
      outcomes.flatMap((outcome) => outcome.response.uncited_claims),
      (claim) => `${claim.paragraph_index}:${claim.claim_text}`,
    ),
  };
  return {
    response: merged,
    counts: countsOf(merged),
    chunks: chunks.length,
    chunkFailures: settled.length - outcomes.length,
    salvagedChunks: outcomes.filter((outcome) => outcome.salvaged).length,
    droppedSpans: outcomes.reduce((sum, outcome) => sum + outcome.droppedSpans, 0),
    droppedItems: outcomes.reduce((sum, outcome) => sum + outcome.droppedItems, 0),
    truncated,
  };
}

function deltas(legacy: AuditCounts, aiFirst: AuditCounts): AuditCounts {
  return {
    citations: aiFirst.citations - legacy.citations,
    references: aiFirst.references - legacy.references,
    matches: aiFirst.matches - legacy.matches,
    style_warnings: aiFirst.style_warnings - legacy.style_warnings,
    uncited_claims: aiFirst.uncited_claims - legacy.uncited_claims,
  };
}

function baseSummary(
  input: ShadowAuditInput,
  startedAt: number,
): ShadowAuditSummary {
  return {
    engine: aiConfig.auditEngine,
    primary_engine: "legacy",
    prompt_version: AUDIT_PROMPT_VERSION,
    status: "skipped",
    reason: null,
    truncated: false,
    chunks: 0,
    chunk_failures: 0,
    salvaged_chunks: 0,
    dropped_spans: 0,
    dropped_items: 0,
    legacy_counts: input.legacyCounts,
    ai_first_counts: null,
    deltas: null,
    duration_ms: Date.now() - startedAt,
  };
}

/**
 * Shadow comparison run. Never throws and never changes the legacy
 * result; AUDIT_ENGINE=ai-first serving lives in pipeline.ts and
 * reuses runAiFirstAudit directly.
 */
export async function runAiFirstAuditShadow(
  input: ShadowAuditInput,
): Promise<ShadowAuditSummary> {
  const startedAt = Date.now();
  const summary = baseSummary(input, startedAt);
  if (aiConfig.auditEngine === "legacy") {
    return { ...summary, reason: "AUDIT_ENGINE=legacy disables the shadow run" };
  }
  if (input.deadline - Date.now() < MIN_REMAINING_MS) {
    return { ...summary, reason: "insufficient time remaining before deadline" };
  }
  try {
    const result = await runAiFirstAudit(input);
    return {
      ...summary,
      status: "completed",
      truncated: result.truncated,
      chunks: result.chunks,
      chunk_failures: result.chunkFailures,
      salvaged_chunks: result.salvagedChunks,
      dropped_spans: result.droppedSpans,
      dropped_items: result.droppedItems,
      ai_first_counts: result.counts,
      deltas: deltas(input.legacyCounts, result.counts),
      duration_ms: Date.now() - startedAt,
    };
  } catch (error) {
    return {
      ...summary,
      status: "failed",
      reason: error instanceof Error ? error.message : "AI-first shadow audit failed",
      duration_ms: Date.now() - startedAt,
    };
  }
}
