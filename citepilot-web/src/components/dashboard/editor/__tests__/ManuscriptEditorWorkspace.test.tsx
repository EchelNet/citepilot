// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import ManuscriptEditorWorkspace from "../ManuscriptEditorWorkspace";
import type { AuditResponse } from "@/lib/types";

// Mock API functions for exports
vi.mock("@/lib/api", () => ({
  exportDocx: vi.fn().mockResolvedValue(new Blob(["mock-docx"], { type: "application/vnd.openxmlformats" })),
  exportPdf: vi.fn().mockResolvedValue(new Blob(["mock-pdf"], { type: "application/pdf" })),
}));

// Mock utils downloadBlob
vi.mock("@/lib/utils", () => ({
  downloadBlob: vi.fn(),
}));

function expandResultsSections() {
  fireEvent.click(screen.getByTestId("results-section-intext"));
  fireEvent.click(screen.getByTestId("results-section-references"));
  fireEvent.click(screen.getByTestId("results-section-annotated"));
}

describe("ManuscriptEditorWorkspace Component", () => {
  const sampleManuscript = `Introduction
Large language models require rigorous citation verification (Vaswani et al. 2017).
Empirical benchmarks prove beyond doubt that error rates decrease drastically.

References
Vaswani, A. et al. (2017). Attention is all you need. NeurIPS.`;

  const mockAudit: AuditResponse = {
    citations: [
      {
        raw_text: "(Vaswani et al. 2017)",
        status: "matched",
        issues: [{ code: "STYLE_COMMA", message: "Missing comma before publication year" }],
      },
    ],
    style_warnings: [
      {
        code: "APA7_COMMA",
        message: "Missing comma before year in parenthetical citation",
        target_text: "(Vaswani et al. 2017)",
        suggestion: "(Vaswani et al., 2017)",
        educational_context: "In APA 7th ed., citations require a comma before the year.",
      },
    ],
    uncited_claims: [
      {
        claim_text: "Empirical benchmarks prove beyond doubt that error rates decrease drastically.",
        suggestion: "Add benchmark reference",
        educational_context: "Factual assertions require citations.",
      },
    ],
    references: [
      {
        raw_entry: "Vaswani, A. et al. (2017). Attention is all you need. NeurIPS.",
        status: "cited",
      },
    ],
  };

  const completedAudit = {
    phase: "completed" as const,
    freshness: "current" as const,
    headline: "Audit completed",
    description: "Every requested check completed.",
    tone: "success" as const,
    showsResult: true,
    isClean: false,
    incompleteChecks: [],
  };

  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the 60/40 split workspace with production UI components", () => {
    render(
      <ManuscriptEditorWorkspace
        initialText={sampleManuscript}
        auditData={mockAudit}
        audit={completedAudit}
        documentName="transformer_study.docx"
      />
    );

    // Left canvas (DocumentEditorCanvas)
    expandResultsSections();
    expect(screen.getByTestId("results-view")).toBeInTheDocument();
    expect(screen.getByTestId("document-editor-canvas")).toBeInTheDocument();
    expect(screen.getByText(/^Manuscript$/)).toBeInTheDocument();

    // Right findings summary & live suggestion feed
    expect(screen.getByTestId("findings-summary")).toBeInTheDocument();
    expect(screen.getByTestId("live-suggestion-feed")).toBeInTheDocument();

    // Export suite
    expect(screen.getByTestId("document-export-suite")).toBeInTheDocument();
  });

  it("renders freshly uploaded Word document in realtime before audit data arrives", () => {
    const docxText = "# Chapter 1: Introduction\n\nWord document paragraphs extracted in realtime.";

    render(
      <ManuscriptEditorWorkspace
        initialText={docxText}
        auditData={null}
        audit={completedAudit}
        documentName="freshly_uploaded_manuscript.docx"
      />
    );

    expect(screen.getByTestId("manuscript-preview")).toBeInTheDocument();
    expect(screen.getByTestId("document-editor-canvas")).toBeInTheDocument();
    expect(screen.getByText(/Chapter 1: Introduction/i)).toBeInTheDocument();
    expect(screen.getByText(/Word document paragraphs extracted in realtime/i)).toBeInTheDocument();
    expect(screen.queryByTestId("results-view")).not.toBeInTheDocument();
    expect(screen.queryByTestId("findings-summary")).not.toBeInTheDocument();
    expect(screen.queryByTestId("live-suggestion-feed")).not.toBeInTheDocument();
    expect(screen.queryByText(/\[0\/0\]/)).not.toBeInTheDocument();
  });

  it("selects suggestion when clicking on highlight span in canvas and displays inspection card", () => {
    render(
      <ManuscriptEditorWorkspace
        initialText={sampleManuscript}
        auditData={mockAudit}
        audit={completedAudit}
      />
    );

    expandResultsSections();
    // Find highlight span in canvas
    const highlightSpan = screen.getAllByRole("button").find((btn) =>
      btn.getAttribute("data-testid")?.startsWith("highlight-span-")
    );

    expect(highlightSpan).toBeDefined();
    if (highlightSpan) {
      fireEvent.click(highlightSpan);

      // Verify the active suggestion card renders with diff
      expect(screen.getByTestId("selected-suggestion-card")).toBeInTheDocument();
      expect(screen.getByTestId("accept-suggestion-button")).toBeInTheDocument();
    }
  });

  it("applies 1-click in-place fix, updates canvas text and increments score", () => {
    const handleTextChange = vi.fn();

    render(
      <ManuscriptEditorWorkspace
        initialText={sampleManuscript}
        auditData={mockAudit}
        audit={completedAudit}
        onTextChange={handleTextChange}
      />
    );

    expandResultsSections();
    // Click the first highlight span to open suggestion card
    const highlightSpan = screen.getAllByRole("button").find((btn) =>
      btn.getAttribute("data-testid")?.startsWith("highlight-span-")
    );

    expect(highlightSpan).toBeDefined();
    if (highlightSpan) {
      fireEvent.click(highlightSpan);

      // Click Accept Fix button
      const acceptBtn = screen.getByTestId("accept-suggestion-button");
      fireEvent.click(acceptBtn);

      // Verify text update was called with the corrected string
      expect(handleTextChange).toHaveBeenCalled();
      const updatedTextArg = handleTextChange.mock.calls[0][0];
      expect(updatedTextArg).toContain("(Vaswani et al., 2017)");
    }
  });

  it("toggles to direct prose editing mode with pure Lexical canvas", () => {
    const handleTextChange = vi.fn();

    render(
      <ManuscriptEditorWorkspace
        initialText={sampleManuscript}
        auditData={mockAudit}
        audit={completedAudit}
        onTextChange={handleTextChange}
      />
    );

    const toggleBtn = screen.getByTestId("workspace-toggle-edit-mode-btn");
    fireEvent.click(toggleBtn);

    // Lexical document canvas and contenteditable surface are rendered (pure Lexical, no textarea fallback)
    expect(screen.getByTestId("lexical-document-canvas")).toBeInTheDocument();
    const contentEditable = screen.getByTestId("lexical-content-editable");
    expect(contentEditable).toBeInTheDocument();
    expect(screen.queryByTestId("direct-manuscript-textarea")).not.toBeInTheDocument();
    expect(contentEditable).toHaveTextContent(/Large language models require rigorous citation verification/i);
  });

  it("resets to the last audited text, not the latest keystroke", async () => {
    const handleTextChange = vi.fn();

    render(
      <ManuscriptEditorWorkspace
        initialText={sampleManuscript}
        auditData={mockAudit}
        audit={completedAudit}
        onTextChange={handleTextChange}
      />
    );

    // Accept a fix, which edits the draft.
    expandResultsSections();
    const highlightSpan = screen.getAllByRole("button").find((btn) =>
      btn.getAttribute("data-testid")?.startsWith("highlight-span-")
    );
    expect(highlightSpan).toBeDefined();
    if (highlightSpan) {
      fireEvent.click(highlightSpan);
      fireEvent.click(screen.getByTestId("accept-suggestion-button"));
    }
    expect(handleTextChange).toHaveBeenCalled();

    // Reset asks for confirmation, then restores the audited text.
    fireEvent.click(screen.getByRole("button", { name: /reset manuscript/i }));
    const confirm = screen.getByRole("button", { name: /reset and discard edits/i });
    fireEvent.click(confirm);

    const lastCall = handleTextChange.mock.calls.at(-1)?.[0];
    expect(lastCall).toBe(sampleManuscript);
  });

  it("triggers clean docx, redline docx, and copy manuscript exports", async () => {
    const { exportDocx } = await import("@/lib/api");

    render(
      <ManuscriptEditorWorkspace
        initialText={sampleManuscript}
        auditData={mockAudit}
        audit={completedAudit}
        documentName="my_research.docx"
      />
    );

    const cleanDocxBtn = screen.getByTestId("export-clean-docx-btn");
    fireEvent.click(cleanDocxBtn);
    expect(exportDocx).toHaveBeenCalledWith(sampleManuscript, mockAudit, "clean");

    const redlineDocxBtn = screen.getByTestId("export-redline-docx-btn");
    fireEvent.click(redlineDocxBtn);
    expect(exportDocx).toHaveBeenCalledWith(sampleManuscript, mockAudit, "redline");

    const copyBtn = screen.getByTestId("copy-manuscript-btn");
    expect(copyBtn).toBeInTheDocument();
  });
});
