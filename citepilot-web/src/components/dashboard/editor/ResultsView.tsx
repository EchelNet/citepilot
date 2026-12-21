"use client";

import React, { useMemo, useState } from "react";
import {
  CITATION_STYLES,
  STYLE_LABELS,
  type AuditResponse,
  type CitationStyle,
} from "@/lib/types";
import type { AuditSummary } from "@/lib/auditState";
import type {
  EditorSuggestion,
  FindingsSummary,
  TextSegment,
} from "@/lib/editor/types";
import { DocumentEditorCanvas } from "./DocumentEditorCanvas";
import { DocumentExportSuite } from "./DocumentExportSuite";
import { FindingsSummaryWidget } from "./RigorScoreWidget";

/**
 * Recite-style results structure inside the CitePilot editorial shell:
 * a black results bar (view toggles + citation-style dropdown), then
 * three collapsed sections — In-Text Citations, Reference List and
 * Annotated Article — with issue counts, exact matches hidden by
 * default, filters, search, magnifier-in-context and expandable rows.
 * Branding, findings copy and export remain CitePilot's own.
 */
export interface ResultsViewProps {
  auditData: AuditResponse;
  audit: AuditSummary;
  summary: FindingsSummary;
  documentName: string;
  manuscriptText: string;
  editorText: string;
  suggestions: EditorSuggestion[];
  selectedSuggestionId: string | null;
  onSelectSuggestion: (id: string | null) => void;
  onAcceptSuggestion: (id: string) => void;
  onDismissSuggestion: (id: string) => void;
  isCustomTyping: boolean;
  onToggleEdit: () => void;
  isDirty: boolean;
  onResetRequest: () => void;
  style?: CitationStyle;
  onStyleChange?: (style: CitationStyle) => void;
  onStartAgain?: () => void;
  onCheckAgain?: () => void;
  checking?: boolean;
  initialHtml?: string;
  textSegments: TextSegment[];
  onUpdateText: (text: string) => void;
  onHoverSuggestion: (id: string | null) => void;
}

type SectionKey = "intext" | "references" | "annotated";
type ViewMode = "single" | "split";

interface ResultRow {
  key: string;
  title: string;
  statusLabel: string;
  issue: boolean;
  exact?: boolean;
  kind: "citation" | "style" | "claim" | "reference" | "suggestion";
  details: string[];
  matchedReference?: string;
  suggestion?: EditorSuggestion;
  contextNeedle?: string;
  year?: string;
  searchText: string;
}

const TEAL = "#0e5a50";

function citationIssue(c: NonNullable<AuditResponse["citations"]>[number]): boolean {
  return (
    c.status !== "matched" ||
    c.match_type === "fuzzy" ||
    (c.issues?.length ?? 0) > 0
  );
}

function referenceIssue(r: NonNullable<AuditResponse["references"]>[number]): boolean {
  return (
    r.status === "orphaned" ||
    r.status === "retracted" ||
    r.crossref_validation?.status === "discrepancies_found"
  );
}

function yearOf(text: string): string | undefined {
  return text.match(/\b(1[5-9]\d\d|20\d\d)\b/)?.[1];
}

function findSuggestion(
  suggestions: EditorSuggestion[],
  needle: string,
  used: Set<string>,
): EditorSuggestion | undefined {
  const n = needle.trim().toLowerCase();
  if (!n) return undefined;
  return suggestions.find(
    (s) =>
      !used.has(s.id) &&
      s.status === "active" &&
      (s.original.trim().toLowerCase() === n ||
        n.includes(s.original.trim().toLowerCase()) ||
        s.original.trim().toLowerCase().includes(n)),
  );
}

function suggestionRow(s: EditorSuggestion): ResultRow {
  return {
    key: `suggestion-${s.id}`,
    title: s.title,
    statusLabel: s.category,
    issue: true,
    kind: "suggestion",
    details: [s.explanation, s.educationalContext ?? ""].filter((d): d is string => Boolean(d)),
    suggestion: s,
    contextNeedle: s.original,
    year: yearOf(s.original),
    searchText: `${s.title} ${s.original} ${s.explanation}`.toLowerCase(),
  };
}

export function ResultsView(props: ResultsViewProps) {
  const {
    auditData,
    audit,
    summary,
    documentName,
    manuscriptText,
    editorText,
    suggestions,
    selectedSuggestionId,
    onSelectSuggestion,
    onAcceptSuggestion,
    onDismissSuggestion,
    isCustomTyping,
    onToggleEdit,
    isDirty,
    onResetRequest,
    style = "apa7",
    onStyleChange,
    onStartAgain,
    onCheckAgain,
    checking = false,
    initialHtml,
    textSegments,
    onUpdateText,
    onHoverSuggestion,
  } = props;

  const [viewMode, setViewMode] = useState<ViewMode>("single");
  const [open, setOpen] = useState<Record<SectionKey, boolean>>({
    intext: false,
    references: false,
    annotated: false,
  });
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [contextRow, setContextRow] = useState<ResultRow | null>(null);
  const [inTextOnlyIssues, setInTextOnlyIssues] = useState(true);
  const [showStyleWarnings, setShowStyleWarnings] = useState(true);
  const [showPossible, setShowPossible] = useState(true);
  const [inTextSearch, setInTextSearch] = useState("");
  const [refOnlyIssues, setRefOnlyIssues] = useState(false);
  const [refSearch, setRefSearch] = useState("");
  const [refYear, setRefYear] = useState("all");
  const [refSort, setRefSort] = useState("document");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const openSuggestions = useMemo(
    () => suggestions.filter((s) => s.status === "active"),
    [suggestions],
  );

  const { inTextRows, referenceRows } = useMemo(() => {
    const used = new Set<string>();
    const inRows: ResultRow[] = (auditData.citations ?? []).map((c, i) => {
      const issue = citationIssue(c);
      const exact = c.status === "matched" && c.match_type === "exact" && !issue;
      const suggestion = issue
        ? findSuggestion(openSuggestions, c.raw_text, used)
        : undefined;
      if (suggestion) used.add(suggestion.id);
      const matched =
        c.matched_reference_index != null
          ? (auditData.references ?? [])[c.matched_reference_index]?.raw_entry
          : undefined;
      return {
        key: `citation-${i}`,
        title: c.raw_text,
        statusLabel: exact
          ? "Exact match"
          : c.status === "matched"
            ? "Possible match"
            : c.status === "no_match"
              ? "No matching reference"
              : "Not checked",
        issue,
        exact,
        kind: "citation" as const,
        details: [
          ...(c.issues ?? []).map((x) => x.message ?? x.code),
          suggestion?.explanation ?? "",
        ].filter((d): d is string => Boolean(d)),
        matchedReference: matched,
        suggestion,
        contextNeedle: c.raw_text,
        year: yearOf(c.raw_text),
        searchText: `${c.raw_text} ${matched ?? ""}`.toLowerCase(),
      };
    });
    for (const w of auditData.style_warnings ?? []) {
      if (w.target_text && (auditData.references ?? []).some((r) => r.raw_entry === w.target_text)) continue;
      const suggestion = findSuggestion(openSuggestions, w.target_text ?? w.message ?? "", used);
      if (suggestion) used.add(suggestion.id);
      inRows.push({
        key: `style-${w.code}-${w.target_text ?? w.message}`,
        title: w.target_text ?? w.message ?? "Style warning",
        statusLabel: "Style warning",
        issue: true,
        kind: "style",
        details: [w.message ?? "", w.suggestion ?? ""].filter((d): d is string => Boolean(d)),
        suggestion,
        contextNeedle: w.target_text,
        year: w.target_text ? yearOf(w.target_text) : undefined,
        searchText: `${w.target_text ?? ""} ${w.message ?? ""}`.toLowerCase(),
      });
    }
    for (const claim of auditData.uncited_claims ?? []) {
      const suggestion = findSuggestion(openSuggestions, claim.claim_text ?? "", used) ?? openSuggestions.find((x) => !used.has(x.id) && x.category === "claim");
      if (suggestion) used.add(suggestion.id);
      inRows.push({
        key: `claim-${(claim.claim_text ?? "Uncited claim").slice(0, 60)}`,
        title: (claim.claim_text ?? "Uncited claim"),
        statusLabel: "Uncited claim",
        issue: true,
        kind: "claim",
        details: [(claim.suggestion ?? claim.educational_context ?? "This claim may need a citation.")],
        suggestion,
        contextNeedle: (claim.claim_text ?? "Uncited claim"),
        searchText: `${(claim.claim_text ?? "Uncited claim")} ${(claim.suggestion ?? claim.educational_context ?? "This claim may need a citation.")}`.toLowerCase(),
      });
    }
    const refRows: ResultRow[] = (auditData.references ?? []).map((r, i) => {
      const issue = referenceIssue(r) || openSuggestions.some((x) => x.category === "reference" && r.raw_entry.includes(x.original.slice(0, 40)));
      const suggestion = issue
        ? findSuggestion(openSuggestions, r.raw_entry, used)
        : undefined;
      if (suggestion) used.add(suggestion.id);
      const citedCount = (auditData.citations ?? []).filter(
        (c) => c.matched_reference_index === i,
      ).length;
      const details = [
        r.status === "orphaned"
          ? "This reference is not cited in the document."
          : r.status === "retracted"
            ? "This reference appears to have been retracted."
            : "",
        r.crossref_validation
          ? "Crossref: " + r.crossref_validation.status
          : "",
        r.parsed_doi ? `DOI: ${r.parsed_doi}` : "No DOI found in this entry.",
        `Found in document: ${citedCount}`,
        suggestion?.explanation ?? "",
      ].filter((d): d is string => Boolean(d));
      return {
        key: `reference-${i}`,
        title: r.raw_entry,
        statusLabel:
          r.status === "cited"
            ? "Cited"
            : r.status === "orphaned"
              ? "Not cited"
              : r.status === "retracted"
                ? "Retracted"
                : "Not checked",
        issue,
        kind: "reference" as const,
        details,
        suggestion,
        contextNeedle: r.raw_entry,
        year: yearOf(r.raw_entry),
        searchText: r.raw_entry.toLowerCase(),
      };
    });
    for (const s of openSuggestions) {
      if (used.has(s.id)) continue;
      if (s.category === "reference" || (auditData.references ?? []).some((r) => r.raw_entry === s.original || r.raw_entry.includes(s.original.slice(0, 40)))) refRows.push(suggestionRow(s));
      else inRows.push(suggestionRow(s));
    }
    return { inTextRows: inRows, referenceRows: refRows };
  }, [auditData, openSuggestions]);

  const inTextIssues = inTextRows.filter((r) => r.issue).length;
  const refIssues = referenceRows.filter((r) => r.issue).length;
  const exactCount = inTextRows.filter((r) => r.exact).length;
  const years = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of referenceRows)
      if (r.year) counts.set(r.year, (counts.get(r.year) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [referenceRows]);

  const visibleInText = inTextRows.filter((r) => {
    if (inTextOnlyIssues && !r.issue) return false;
    if (!showStyleWarnings && r.kind === "style") return false;
    if (!showPossible && r.statusLabel === "Possible match") return false;
    if (inTextSearch && !r.searchText.includes(inTextSearch.toLowerCase()))
      return false;
    return true;
  });
  const visibleRefs = referenceRows
    .filter((r) => {
      if (refOnlyIssues && !r.issue) return false;
      if (refYear !== "all" && r.year !== refYear) return false;
      if (refSearch && !r.searchText.includes(refSearch.toLowerCase()))
        return false;
      return true;
    })
    .sort((a, b) =>
      refSort === "author"
        ? a.title.localeCompare(b.title)
        : refSort === "year"
          ? (b.year ?? "").localeCompare(a.year ?? "")
          : 0,
    );

  const toggleSection = (key: SectionKey) =>
    setOpen((prev) => ({ ...prev, [key]: !prev[key] }));

  const copySuggestion = async (s: EditorSuggestion) => {
    try {
      await navigator.clipboard.writeText(s.replacement || s.title);
      setCopiedId(s.id);
    } catch {
      setCopiedId(null);
    }
  };

  const renderRow = (row: ResultRow, index: number) => {
    const expanded =
      expandedRow === row.key ||
      (row.suggestion != null && row.suggestion.id === selectedSuggestionId);
    return (
      <li
        key={row.key}
        data-testid={`result-row-${row.key}`}
        className="border-b border-[#e7ddc8] last:border-b-0"
      >
        <div className="flex items-start gap-3 px-4 py-3">
          <span
            aria-hidden
            className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
            style={{ backgroundColor: row.issue ? "#b91c1c" : TEAL }}
          >
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="break-words text-sm font-semibold text-stone-900">
              {row.title}
            </p>
            <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-stone-500">
              {row.statusLabel}
            </p>
            {row.suggestion ? (
              <p className="mt-1 text-[13px] text-stone-700">
                <span>{row.suggestion.title !== row.title ? row.suggestion.title : ""}</span>
                {(row.suggestion.applyable === false || row.suggestion.guidance) ? <span> - Needs your input</span> : null}
                {row.suggestion.guidance ? <span>{` - ${row.suggestion.guidance}`}</span> : null}
              </p>
            ) : null}
          </div>
          {row.contextNeedle ? (
            <button
              type="button"
              aria-label={`See ${row.title} in context`}
              title="See in context"
              onClick={() => setContextRow(row)}
              className="shrink-0 rounded-full border border-stone-300 bg-white px-2 py-1 text-sm hover:bg-stone-100"
            >
              {"\u2315"}
            </button>
          ) : null}
          {row.suggestion ? (
            <button
              type="button"
              aria-label={`Ignore ${row.title}`}
              title="Ignore this finding"
              onClick={() => onDismissSuggestion(row.suggestion!.id)}
              className="shrink-0 rounded-full border border-stone-300 bg-white px-2 py-1 text-sm hover:bg-stone-100"
            >
              {"\u2298"}
            </button>
          ) : null}
          <button
            type="button"
            aria-expanded={expanded}
            aria-label={`${expanded ? "Collapse" : "Expand"} ${row.title}`}
            onClick={() => {
              setExpandedRow(expanded ? null : row.key);
              if (row.suggestion) onSelectSuggestion(row.suggestion.id);
            }}
            className="shrink-0 rounded-full border border-stone-300 bg-white px-2 py-1 text-sm hover:bg-stone-100"
          >
            {expanded ? "\u25b2" : "\u25bc"}
          </button>
        </div>
        {expanded ? (
          <div className="space-y-2 px-4 pb-4 pl-[52px] text-sm text-stone-700">
            {row.details.map((d, i) => (
              <p key={i}>{d}</p>
            ))}
            {row.matchedReference ? (
              <p className="rounded bg-[#f3ecdc] px-3 py-2 text-[13px]">
                <span className="font-semibold">Matched reference: </span>
                {row.matchedReference}
              </p>
            ) : null}
            {row.suggestion ? (
              <div
                data-testid="selected-suggestion-card"
                className="space-y-2 rounded border border-[#d9cfb8] bg-white px-3 py-3"
              >
                <p className="font-semibold text-stone-900">
                  {row.suggestion.title !== row.title ? row.suggestion.title : ""}
                </p>
                {row.suggestion.replacement ? (
                  <p className="rounded bg-emerald-50 px-2 py-1 text-[13px]">
                    {row.suggestion.replacement}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {row.suggestion.applyable !== false && !row.suggestion.guidance ? (
                  <button
                    type="button"
                    data-testid="accept-suggestion-button"
                    onClick={() => onAcceptSuggestion(row.suggestion!.id)}
                    className="rounded bg-[#0e5a50] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0a463f]"
                  >
                    Accept fix
                  </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => onDismissSuggestion(row.suggestion!.id)}
                    className="rounded border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-100"
                  >
                    Dismiss
                  </button>
                  <button
                    type="button"
                    onClick={() => void copySuggestion(row.suggestion!)}
                    className="rounded border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-100"
                  >
                    {copiedId === row.suggestion.id ? "Copied" : "Copy fix"}
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </li>
    );
  };

  const sectionHeader = (
    key: SectionKey,
    title: string,
    countLabel: string,
    subtitle: string,
  ) => (
    <button
      type="button"
      data-testid={`results-section-${key}`}
      aria-expanded={open[key]}
      onClick={() => toggleSection(key)}
      className="flex w-full items-center gap-3 px-4 py-3 text-left text-white"
      style={{ backgroundColor: TEAL }}
    >
      <span aria-hidden className="text-sm">
        {open[key] ? "\u25bc" : "\u25b6"}
      </span>
      <span className="font-serif text-lg font-semibold">
        {title}{" "}
        <span className="text-sm font-normal opacity-90">[{countLabel}]</span>
      </span>
      <span className="ml-auto hidden text-right text-xs opacity-80 sm:block">
        {subtitle}
      </span>
    </button>
  );

  const contextText = (() => {
    if (!contextRow?.contextNeedle) return null;
    const needle = contextRow.contextNeedle;
    const source = editorText || manuscriptText;
    const at = source.toLowerCase().indexOf(needle.toLowerCase());
    if (at < 0) return { before: "", match: needle, after: "" };
    return {
      before: source.slice(Math.max(0, at - 320), at),
      match: source.slice(at, at + needle.length),
      after: source.slice(at + needle.length, at + needle.length + 320),
    };
  })();

  return (
    <div data-testid="results-view" className="overflow-hidden rounded-xl border border-[#d9cfb8] bg-[#fbf7ee]">
      <div className="flex flex-wrap items-center gap-3 bg-[#111111] px-4 py-3 text-white">
        <div className="min-w-0">
          <p className="font-serif text-lg font-semibold leading-tight">CitePilot Results</p>
          <p className="max-w-[260px] truncate text-xs text-stone-300">{documentName}</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2" role="group" aria-label="Results view">
          <button type="button" data-testid="view-toggle-single" aria-pressed={viewMode === "single"} onClick={() => setViewMode("single")} className={`rounded px-3 py-1.5 text-xs font-semibold ${viewMode === "single" ? "bg-white text-black" : "border border-stone-600 text-stone-200 hover:bg-stone-800"}`}>
            Single view
          </button>
          <button type="button" data-testid="view-toggle-split" aria-pressed={viewMode === "split"} onClick={() => setViewMode("split")} className={`rounded px-3 py-1.5 text-xs font-semibold ${viewMode === "split" ? "bg-white text-black" : "border border-stone-600 text-stone-200 hover:bg-stone-800"}`}>
            Split view
          </button>
          <label className="flex items-center gap-2 text-xs text-stone-300">
            Citation style
            <select data-testid="results-style-select" aria-label="Citation style" value={style} disabled={!onStyleChange} onChange={(e) => onStyleChange?.(e.target.value as CitationStyle)} className="rounded border border-stone-600 bg-[#1c1917] px-2 py-1.5 text-xs font-semibold text-white">
              {CITATION_STYLES.map((s) => (
                <option key={s} value={s}>{STYLE_LABELS[s]}</option>
              ))}
            </select>
          </label>
          <button type="button" data-testid="workspace-toggle-edit-mode-btn" onClick={() => { onToggleEdit(); setOpen((p) => ({ ...p, annotated: true })); }} className="rounded border border-stone-600 px-3 py-1.5 text-xs font-semibold text-stone-100 hover:bg-stone-800">
            {isCustomTyping ? "Preview document" : "Edit document"}
          </button>
          <button type="button" aria-label="Reset manuscript to the last audited text" disabled={!isDirty} onClick={onResetRequest} className="rounded border border-stone-600 px-3 py-1.5 text-xs font-semibold text-stone-100 enabled:hover:bg-stone-800 disabled:opacity-40">
            Reset
          </button>
          {onCheckAgain ? (
            <button type="button" disabled={checking} onClick={onCheckAgain} className="rounded bg-[#0e5a50] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0a463f] disabled:opacity-50">
              {checking ? "Checking..." : "Check citations"}
            </button>
          ) : null}
          {onStartAgain ? (
            <button type="button" onClick={onStartAgain} className="rounded border border-stone-600 px-3 py-1.5 text-xs font-semibold text-stone-100 hover:bg-stone-800">
              Start again
            </button>
          ) : null}
          <a href="#citepilot-export" className="rounded bg-white px-3 py-1.5 text-xs font-semibold text-black hover:bg-stone-200">Export</a>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-b border-[#e7ddc8] px-4 py-3">
        <FindingsSummaryWidget summary={summary} audit={audit} />
        <p className="text-xs text-stone-600">
          {`${inTextIssues} in-text issue${inTextIssues === 1 ? "" : "s"} of ${inTextRows.length} checked; ${exactCount} exact match${exactCount === 1 ? "" : "es"} hidden by default. ${refIssues} reference issue${refIssues === 1 ? "" : "s"} of ${referenceRows.length}.`}
        </p>
      </div>
      <div className={viewMode === "split" ? "grid items-start gap-0 lg:grid-cols-2" : ""}>
        <section aria-label="In-Text Citations" className="border-b border-[#d9cfb8] lg:border-r">
          {sectionHeader("intext", "In-Text Citations", `${inTextIssues}/${inTextRows.length}`, "Citations in your document, checked against the reference list")}
          {open.intext ? (
            <div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-[#efe8d8] px-4 py-2.5 text-xs text-stone-700">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={inTextOnlyIssues} onChange={(e) => setInTextOnlyIssues(e.target.checked)} /> Show only issues</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={showStyleWarnings} onChange={(e) => setShowStyleWarnings(e.target.checked)} /> Show style warnings</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={showPossible} onChange={(e) => setShowPossible(e.target.checked)} /> Show possible matches</label>
                <label className="ml-auto flex items-center gap-1.5">
                  <span aria-hidden>{"\u2315"}</span>
                  <input type="search" aria-label="Search in-text citations" placeholder="Search citations" value={inTextSearch} onChange={(e) => setInTextSearch(e.target.value)} className="w-40 rounded border border-stone-300 bg-white px-2 py-1" />
                </label>
              </div>
              {visibleInText.length ? (
                <ul data-testid="live-suggestion-feed">{visibleInText.map((row, i) => renderRow(row, i))}</ul>
              ) : (
                <p data-testid="live-suggestion-feed" className="px-4 py-6 text-sm text-stone-600">No in-text citations match these filters. Exact matches are hidden while Show only issues is on.</p>
              )}
            </div>
          ) : null}
        </section>
        <section aria-label="Reference List" className="border-b border-[#d9cfb8]">
          {sectionHeader("references", "Reference List", `${refIssues}/${referenceRows.length}`, "References checked for citation, DOI and Crossref match")}
          {open.references ? (
            <div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-[#efe8d8] px-4 py-2.5 text-xs text-stone-700">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={refOnlyIssues} onChange={(e) => setRefOnlyIssues(e.target.checked)} /> Show only issues</label>
                <label className="flex items-center gap-1.5">Filter by year
                  <select aria-label="Filter references by year" value={refYear} onChange={(e) => setRefYear(e.target.value)} className="rounded border border-stone-300 bg-white px-1.5 py-1">
                    <option value="all">All years ({referenceRows.length})</option>
                    {years.map(([y, n]) => (<option key={y} value={y}>{y} ({n})</option>))}
                  </select>
                </label>
                <label className="flex items-center gap-1.5">Sort by
                  <select aria-label="Sort references" value={refSort} onChange={(e) => setRefSort(e.target.value)} className="rounded border border-stone-300 bg-white px-1.5 py-1">
                    <option value="document">Document order</option>
                    <option value="author">Author</option>
                    <option value="year">Year</option>
                  </select>
                </label>
                <label className="ml-auto flex items-center gap-1.5">
                  <span aria-hidden>{"\u2315"}</span>
                  <input type="search" aria-label="Search references by author" placeholder="Filter by author" value={refSearch} onChange={(e) => setRefSearch(e.target.value)} className="w-40 rounded border border-stone-300 bg-white px-2 py-1" />
                </label>
              </div>
              {visibleRefs.length ? (
                <ul>{visibleRefs.map((row, i) => renderRow(row, i))}</ul>
              ) : (
                <p className="px-4 py-6 text-sm text-stone-600">No references match these filters.</p>
              )}
            </div>
          ) : null}
        </section>
      </div>
      <section aria-label="Annotated Article">
        {sectionHeader("annotated", "Annotated Article", `${summary.active} open findings`, "Your document with citations highlighted where they appear")}
        {open.annotated ? (
          <div className="space-y-3 px-4 py-4">
            <p className="flex flex-wrap gap-4 text-xs text-stone-600">
              <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-[#b91c1c]" /> Needs attention</span>
              <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: TEAL }} /> Matched</span>
              <span>Select a highlighted citation to open its finding above.</span>
            </p>
            <DocumentEditorCanvas
              currentText={editorText}
              initialHtml={initialHtml}
              textSegments={textSegments}
              isCustomTyping={isCustomTyping}
              onUpdateText={onUpdateText}
              onSelectSuggestion={(id) => { onSelectSuggestion(id); if (id) setOpen((p) => ({ ...p, intext: true })); }}
              onHoverSuggestion={onHoverSuggestion}
            />
          </div>
        ) : null}
      </section>
      <div id="citepilot-export" className="border-t border-[#d9cfb8] px-4 py-4">
        <DocumentExportSuite data={auditData} audit={audit} documentName={documentName} manuscriptText={editorText} />
      </div>
      {contextRow && contextText ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Citation in context">
          <div data-testid="citation-context-dialog" className="max-h-[80vh] w-full max-w-2xl overflow-auto rounded-xl bg-[#fbf7ee] p-5 shadow-xl">
            <div className="mb-3 flex items-start justify-between gap-3">
              <h3 className="font-serif text-lg font-semibold text-stone-900">In context</h3>
              <button type="button" onClick={() => setContextRow(null)} className="rounded border border-stone-300 px-2 py-1 text-xs font-semibold hover:bg-white">Close</button>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-7 text-stone-700">
              {contextText.before}<mark className="rounded bg-amber-200 px-0.5">{contextText.match}</mark>{contextText.after}
            </p>
            {contextRow.details.length ? (
              <div className="mt-4 space-y-1 border-t border-[#e7ddc8] pt-3 text-sm text-stone-700">
                {contextRow.details.map((d, i) => (<p key={i}>{d}</p>))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
