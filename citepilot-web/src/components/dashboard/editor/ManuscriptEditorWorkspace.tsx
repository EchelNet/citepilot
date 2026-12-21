"use client";

import React, { useState } from "react";
import type { AuditResponse, AuditMode, CitationStyle } from "@/lib/types";
import type { AuditSummary } from "@/lib/auditState";
import { ResultsView } from "./ResultsView";
import { DocumentEditorCanvas } from "./DocumentEditorCanvas";
import { useRealtimeDocumentEditor } from "@/lib/editor/useRealtimeDocumentEditor";

import Modal from "@/components/ui/Modal";

export interface ManuscriptEditorWorkspaceProps {
  initialText: string;
  initialHtml?: string;
  auditData: AuditResponse | null;
  audit: AuditSummary;
  /** True when the current text differs from the audited revision. */
  isStale?: boolean;
  documentName?: string;
  mode?: AuditMode;
  onTextChange?: (newText: string) => void;
  onRequestReAudit?: (newText: string) => void;
  className?: string;
  style?: CitationStyle;
  onStyleChange?: (style: CitationStyle) => void;
  onStartAgain?: () => void;
  checking?: boolean;
}

export const ManuscriptEditorWorkspace: React.FC<ManuscriptEditorWorkspaceProps> = ({
  initialText,
  initialHtml,
  auditData,
  audit,
  isStale = false,
  documentName = "manuscript.docx",
  onTextChange,
  onRequestReAudit,
  style,
  onStyleChange,
  onStartAgain,
  checking,
  className = "",
}) => {
  const {
    manuscriptText,
    suggestions,
    
    selectedSuggestion,
    isCustomTyping,
    isDirty,
    findings,
    textSegments,
    setSelectedSuggestionId,
    setHoveredSuggestionId,
    setIsCustomTyping,
    acceptSuggestion,
    dismissSuggestion,
    updateText,
    resetDraft,
    
  } = useRealtimeDocumentEditor({
    initialText,
    initialAudit: auditData,
    onTextChange,
    onRequestReAudit,
  });

  const [confirmReset, setConfirmReset] = useState(false);

  const performReset = () => {
    resetDraft();
    setConfirmReset(false);
  };

  return (
    <section
      data-testid="manuscript-editor-workspace"
      aria-labelledby="manuscript-editor-heading"
      className={`w-full max-w-[1200px] mx-auto transition-all ${className}`.trim()}
    >
      <div className="bg-[#ffffff] border border-[#d9cfb8] rounded-lg p-4 sm:p-6 lg:p-8 shadow-none space-y-5 sm:space-y-6">
        <h2 id="manuscript-editor-heading" className="sr-only">
          Manuscript review
        </h2>

          {isStale && (
            <p className="text-[11px] font-semibold text-[#7a530c] bg-[#f1e4c8] border border-[#ecd9a8] rounded-lg px-2.5 py-1.5">
              Edited since the last audit — re-run it to refresh findings.
            </p>
          )}
        {auditData ? (
          <ResultsView
            auditData={auditData}
          audit={audit}
          summary={findings}
          documentName={documentName}
          manuscriptText={initialText}
          editorText={manuscriptText}
          suggestions={suggestions}
          selectedSuggestionId={selectedSuggestion?.id ?? null}
          onSelectSuggestion={setSelectedSuggestionId}
          onAcceptSuggestion={acceptSuggestion}
          onDismissSuggestion={dismissSuggestion}
          isCustomTyping={isCustomTyping}
          onToggleEdit={() => setIsCustomTyping((v) => !v)}
          isDirty={isDirty}
          onResetRequest={() => setConfirmReset(true)}
          style={style}
          onStyleChange={onStyleChange}
          onStartAgain={onStartAgain}
          onCheckAgain={onRequestReAudit ? () => onRequestReAudit(manuscriptText) : undefined}
          checking={checking}
          initialHtml={initialHtml}
          textSegments={textSegments}
          onUpdateText={updateText}
          onHoverSuggestion={setHoveredSuggestionId}
        />
      ) : (
        <div data-testid="manuscript-preview" className="rounded-2xl border border-[#e3d9c8] bg-[#fffdf8] p-4 sm:p-6">
          <p className="text-sm font-bold text-[#221d16]">Manuscript preview</p>
          <p className="mt-1 text-sm text-[#5c5344]">Run Check citations to see your in-text citations, reference list and annotated article results.</p>
          <div className="mt-4">
            <DocumentEditorCanvas
              currentText={manuscriptText}
              initialHtml={initialHtml}
              textSegments={textSegments}
              isCustomTyping={isCustomTyping}
              onUpdateText={updateText}
              onSelectSuggestion={setSelectedSuggestionId}
              onHoverSuggestion={setHoveredSuggestionId}
            />
          </div>
        </div>
      )}
        </div>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset manuscript?"
        description="This restores the last audited text and discards edits and accepted fixes made since then."
        initialFocusId="confirm-reset-button"
        dismissOnBackdrop={false}
      >
        <div className="flex flex-col sm:flex-row gap-2 justify-end">
          <button
            type="button"
            onClick={() => setConfirmReset(false)}
            className="min-h-11 px-4 rounded-lg border border-[#8f836c] text-xs font-bold text-[#221d16] bg-white hover:bg-[#faf6ec] cursor-pointer"
          >
            Keep my edits
          </button>
          <button
            id="confirm-reset-button"
            type="button"
            onClick={performReset}
            className="min-h-11 px-4 rounded-lg bg-[#a32b21] hover:bg-[#7d1f18] text-white text-xs font-bold cursor-pointer"
          >
            Reset and discard edits
          </button>
        </div>
      </Modal>
    </section>
  );
};

export default ManuscriptEditorWorkspace;
