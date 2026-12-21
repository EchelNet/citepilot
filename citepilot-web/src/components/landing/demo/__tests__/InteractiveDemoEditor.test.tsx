// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { InteractiveDemoEditor } from "../InteractiveDemoEditor";
import { DEMO_EXAMPLES } from "../examples";
import { adaptAuditResponseToSuggestions } from "@/lib/editor/suggestionAdapter";

function expandResultsSections() {
  for (const id of ["results-section-intext", "results-section-references", "results-section-annotated"]) {
    const el = screen.queryByTestId(id);
    if (el && el.getAttribute("aria-expanded") !== "true") fireEvent.click(el);
  }
}

describe("InteractiveDemoEditor (the dashboard workspace, seeded)", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the dashboard workspace: canvas, findings summary, findings list, toolbar", () => {
    render(<InteractiveDemoEditor />);

    expect(screen.getByTestId("interactive-demo-editor")).toBeInTheDocument();
    expandResultsSections();
    expect(screen.getByTestId("document-editor-canvas")).toBeInTheDocument();
    expect(screen.getByTestId("findings-summary")).toBeInTheDocument();
    expect(screen.getByTestId("live-suggestion-feed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /edit document/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /reset/i })).toBeInTheDocument();
  });

  it("shows exactly the findings the dashboard returns for the sample text", () => {
    render(<InteractiveDemoEditor />);

    // Same titles, in the same human wording, as the production audit.
    expandResultsSections();
    expect(screen.getByText("Missing comma in citation")).toBeInTheDocument();
    expect(screen.getByText("Unsubstantiated empirical claim")).toBeInTheDocument();
    expect(
      screen.getByText("Citation year does not match reference")
    ).toBeInTheDocument();
    expect(screen.getAllByText("Missing DOI or URL")).toHaveLength(2);
    expect(screen.queryByText(/Style Rule:/)).toBeNull();
  });

  it("makes no unverifiable verification or DOI claims", () => {
    const { container } = render(<InteractiveDemoEditor />);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/crossref verified/i);
    expect(text).not.toMatch(/\bdoi:/i);
    expect(text).not.toMatch(/rigor score/i);
  });

  it("applies a one-click fix through the production mutation engine", () => {
    render(<InteractiveDemoEditor />);

    expandResultsSections();
    fireEvent.click(screen.getByTestId("highlight-span-style-0"));
    fireEvent.click(screen.getByTestId("accept-suggestion-button"));

    expect(
      screen.getByTestId("interactive-manuscript-canvas").textContent
    ).toContain("(Vaswani et al., 2017)");
    expect(
      screen.getByTestId("interactive-manuscript-canvas").textContent
    ).not.toContain("Change to");
  });

  it("corrects the citation year to the reference-list year", () => {
    render(<InteractiveDemoEditor />);

    expandResultsSections();
    fireEvent.click(screen.getByTestId("highlight-span-citation-0"));
    fireEvent.click(screen.getByTestId("accept-suggestion-button"));

    expect(
      screen.getByTestId("interactive-manuscript-canvas").textContent
    ).toContain("(Devlin et al., 2018)");
  });

  it("offers guidance, not a destructive Apply button, for a missing DOI", () => {
    render(<InteractiveDemoEditor />);

    expandResultsSections();
    fireEvent.click(screen.getByTestId("highlight-span-style-1"));

    expect(screen.getAllByText(/needs your input/i).length).toBeGreaterThan(0);
    expect(screen.queryByTestId("accept-suggestion-button")).toBeNull();
    expect(
      screen.getByTestId("interactive-manuscript-canvas").textContent
    ).toContain("BERT: Pre-training of deep bidirectional transformers");
  });

  it("switches between worked examples", () => {
    render(<InteractiveDemoEditor />);

    expandResultsSections();
    expect(screen.getByTestId("highlight-span-citation-0")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Patient adherence" }));

    expandResultsSections();
    expect(screen.getByTestId("highlight-span-style-0")).toBeInTheDocument();
    expect(screen.queryByTestId("highlight-span-citation-0")).toBeNull();
    expect(screen.getAllByText(/88\.5%/).length).toBeGreaterThan(0);
  });

  it("seeds each example with a dashboard audit snapshot, not hand-authored findings", () => {
    for (const example of DEMO_EXAMPLES) {
      const suggestions = adaptAuditResponseToSuggestions(
        example.auditData,
        example.text
      );
      expect(suggestions.length).toBeGreaterThan(0);
      for (const suggestion of suggestions) {
        expect(suggestion.status).toBe("active");
        expect(suggestion.title).not.toMatch(/_/);
        if (suggestion.applyable === false) {
          expect(suggestion.replacement).toBe(suggestion.original);
          expect(suggestion.guidance).toBeTruthy();
        } else {
          expect(suggestion.replacement).not.toBe(suggestion.original);
          expect(suggestion.replacement).not.toMatch(/^change to /i);
        }
      }
    }
  });
});
