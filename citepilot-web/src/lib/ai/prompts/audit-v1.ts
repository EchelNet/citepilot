/**
 * AI-first single-pass audit prompt (audit-v1).
 *
 * One model call audits the whole manuscript: it extracts in-text
 * citations, parses the reference list, matches citations to
 * references, flags style warnings, and finds uncited claims. The
 * response shape is AiFirstAuditResponseSchema in ../schemas, which
 * reuses the same item schemas as the legacy staged pipeline so the
 * two engines can be compared field by field in shadow mode.
 */
export const AUDIT_PROMPT_VERSION = "audit-v1";

export const AI_FIRST_AUDIT_SYSTEM_PROMPT =
  "You are CitePilot's AI-first citation auditor. Audit the manuscript " +
  "in a single pass and return only the requested JSON object. Never " +
  "invent citations, references, DOIs, or page numbers that are not in " +
  "the supplied text; use null or an empty string when a field is absent.";

export interface AiFirstAuditPromptInput {
  bodyText: string;
  referencesText: string;
  citationStyle: string;
}

export function buildAiFirstAuditPrompt(input: AiFirstAuditPromptInput): string {
  return [
    `Audit this manuscript for citation consistency in the ${input.citationStyle} style.`,
    "",
    "Return a JSON object with exactly these keys:",
    '- "citations": every in-text citation, each with raw_text, paragraph_index,',
    "  char_start, char_end, context, extracted_authors (array of surnames),",
    "  extracted_year, and citation_type.",
    '- "references": every reference-list entry, each with raw_entry, position,',
    "  parsed_authors (array of {family, given}), parsed_year, parsed_title,",
    "  parsed_journal, parsed_volume, parsed_issue, parsed_pages, parsed_doi,",
    "  parsed_url, and reference_type.",
    '- "matches": one entry per citation with citation_raw_text,',
    "  matched_reference_index (0-based, or null when no reference matches),",
    "  matched_reference_text, match_type, confidence (0 to 1), author_score,",
    "  year_score, and issues (array of {code, message}).",
    '- "style_warnings": formatting problems for the requested style, each',
    "  with code, category, target_text, message, suggestion, and severity.",
    '- "uncited_claims": factual claims that need a citation but have none,',
    "  each with paragraph_index, claim_text, reason, and severity.",
    "",
    "Use empty arrays when a section has no findings. Paragraph indexes are",
    "0-based over the manuscript body paragraphs.",
    "",
    "Manuscript body:",
    input.bodyText,
    "",
    "Reference list:",
    input.referencesText,
  ].join("\n");
}
