/**
 * AI-first audit prompt (audit-v1), chunked edition.
 *
 * The manuscript body is audited in ~35k-char chunks (see
 * ai-first-audit.ts); each call receives one chunk plus the full
 * reference list and returns citations, references, matches, style
 * warnings, and uncited claims for that chunk. The response shape is
 * AiFirstAuditResponseSchema in ../schemas, reusing the legacy item
 * schemas so shadow comparisons and ai-first serving share fields.
 *
 * Span contract: char_start/char_end are offsets within the supplied
 * chunk text and must bound the exact raw_text; paragraph_index is
 * 0-based within the chunk. The caller rebases both to manuscript
 * offsets and drops citations whose span cannot be verified against
 * the manuscript (span guard), so approximate spans are worse than
 * copying raw_text exactly.
 */
export const AUDIT_PROMPT_VERSION = "audit-v1";

export const AI_FIRST_AUDIT_SYSTEM_PROMPT =
  "You are CitePilot's AI-first citation auditor. Audit the supplied " +
  "manuscript chunk in a single pass and return only the requested " +
  "JSON object. Never invent citations, references, DOIs, or page " +
  "numbers that are not in the supplied text; use null or an empty " +
  "string when a field is absent. Copy raw_text exactly from the " +
  "chunk and make char_start/char_end bound that exact text.";

export interface AiFirstAuditPromptInput {
  bodyText: string;
  referencesText: string;
  citationStyle: string;
  chunkIndex?: number;
  chunkTotal?: number;
}

export function buildAiFirstAuditPrompt(input: AiFirstAuditPromptInput): string {
  const chunkLine =
    input.chunkTotal && input.chunkTotal > 1
      ? `This is chunk ${(input.chunkIndex ?? 0) + 1} of ${input.chunkTotal} of the manuscript body. Audit only citations and claims in this chunk; the reference list is complete.`
      : "This is the complete manuscript body.";
  return [
    `Audit this manuscript for citation consistency in the ${input.citationStyle} style.`,
    chunkLine,
    "",
    "Return a JSON object with exactly these keys:",
    '- "citations": every in-text citation in this chunk, each with raw_text,',
    "  paragraph_index (0-based within this chunk), char_start and char_end",
    "  (offsets within this chunk bounding the exact raw_text), context,",
    "  extracted_authors (array of surnames), extracted_year, citation_type.",
    '- "references": every reference-list entry, each with raw_entry, position,',
    "  parsed_authors (array of {family, given}), parsed_year, parsed_title,",
    "  parsed_journal, parsed_volume, parsed_issue, parsed_pages, parsed_doi,",
    "  parsed_url, and reference_type.",
    '- "matches": one entry per citation in this chunk with citation_raw_text,',
    "  matched_reference_index (0-based, or null when no reference matches),",
    "  matched_reference_text, match_type, confidence (0 to 1), author_score,",
    "  year_score, and issues (array of {code, message}).",
    '- "style_warnings": formatting problems for the requested style, each',
    "  with code, category, target_text, message, suggestion, and severity.",
    '- "uncited_claims": factual claims in this chunk that need a citation',
    "  but have none, each with paragraph_index (0-based within this chunk),",
    "  claim_text, reason, and severity.",
    "",
    "Use empty arrays when a section has no findings.",
    "",
    "Manuscript body chunk:",
    input.bodyText,
    "",
    "Reference list:",
    input.referencesText,
  ].join("\n");
}
