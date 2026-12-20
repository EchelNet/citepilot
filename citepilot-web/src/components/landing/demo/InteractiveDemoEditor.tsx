"use client";

import React, { useMemo, useState } from "react";
import { ManuscriptEditorWorkspace } from "@/components/dashboard/editor/ManuscriptEditorWorkspace";
import {
  auditReducer,
  auditSummary,
  CHECK_IDS,
  createAuditState,
} from "@/lib/auditState";
import { DEMO_EXAMPLES } from "./examples";

export interface InteractiveDemoEditorProps {
  defaultDraftId?: string;
  className?: string;
}

/**
 * The landing demo is the dashboard, not a mock of it. It renders the
 * production ManuscriptEditorWorkspace — same manuscript canvas, findings
 * summary, findings feed, Edit/Reset toolbar, reset confirmation and
 * export suite, with the same styles and interactions — seeded with a
 * snapshot of the audit the production pipeline returns for the sample
 * text (see examples.ts). The only demo-specific chrome is the example
 * switcher above the workspace. "Edit document" hands off to the real
 * dashboard, where the visitor can paste their own manuscript.
 */
export function InteractiveDemoEditor({
  defaultDraftId,
  className = "",
}: InteractiveDemoEditorProps) {
  const [activeExampleId, setActiveExampleId] = useState(
    DEMO_EXAMPLES.find((example) => example.id === defaultDraftId)?.id ??
      DEMO_EXAMPLES[0].id
  );
  const [resetNonce, setResetNonce] = useState(0);
  const example =
    DEMO_EXAMPLES.find((item) => item.id === activeExampleId) ??
    DEMO_EXAMPLES[0];

  // The exact summary the dashboard derives for a completed audit, so the
  // headline and description match the app word for word.
  const audit = useMemo(
    () =>
      auditSummary(
        auditReducer(createAuditState(), {
          type: "audit/loaded",
          data: example.auditData,
          checks: [...CHECK_IDS],
          status: "complete",
          style: "apa7",
          mode: "full",
          at: 0,
        })
      ),
    [example]
  );

  return (
    <section
      data-testid="interactive-demo-editor"
      className={`bg-[#f1ebdc] border border-[#d9cfb8] rounded-lg p-4 sm:p-5 ${className}`.trim()}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div
          role="tablist"
          aria-label="Worked examples"
          className="flex flex-wrap gap-2"
        >
          {DEMO_EXAMPLES.map((item) => {
            const isActive = item.id === example.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveExampleId(item.id)}
                className={`min-h-11 px-3.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#1E5E4B] border-[#1E5E4B] text-white"
                    : "bg-[#ffffff] border-[#8f836c] text-[#5c5344] hover:text-[#221d16] hover:border-[#1E5E4B]"
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#5c5344] max-w-md">{example.blurb}</p>
      </div>

      <ManuscriptEditorWorkspace
        key={`${example.id}-${resetNonce}`}
        initialText={example.text}
        auditData={example.auditData}
        audit={audit}
        onEditDocument={() => {
          window.location.href = "/dashboard";
        }}
        onReset={() => setResetNonce((nonce) => nonce + 1)}
      />
    </section>
  );
}

export default InteractiveDemoEditor;
