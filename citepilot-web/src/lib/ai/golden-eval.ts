import type { AuditCounts } from "./ai-first-audit";

/**
 * Golden evaluation set for the AI-first audit engine.
 *
 * Each case is a small manuscript with the finding counts a correct
 * audit must produce (exact for citations/references/matches, minimums
 * for style warnings and uncited claims, which are judgement calls).
 * scoreGoldenCase grades an AuditCounts (from either engine, so the
 * shadow deltas can be scored the same way) and returns per-section
 * pass/fail plus an overall score in [0, 1]. Run against a live
 * engine before promoting AUDIT_ENGINE from shadow to ai-first;
 * the unit tests pin the scoring and the case expectations.
 */
export interface GoldenCase {
  id: string;
  citationStyle: string;
  bodyText: string;
  referencesText: string;
  expected: AuditCounts;
  minimums: Pick<AuditCounts, "style_warnings" | "uncited_claims">;
}

export const GOLDEN_CASES: GoldenCase[] = [
  {
    id: "apa-clean-two-citations",
    citationStyle: "APA 7th",
    bodyText:
      "Self-efficacy shapes persistence in the face of difficulty (Bandura, 1977). " +
      "Intrinsic motivation likewise sustains engagement over time (Deci & Ryan, 2000).",
    referencesText:
      "Bandura, A. (1977). Self-efficacy: Toward a unifying theory of behavioral change. Psychological Review, 84(2), 191-215.\n" +
      "Deci, E. L., & Ryan, R. M. (2000). The \"what\" and \"why\" of goal pursuits. Psychological Inquiry, 11(4), 227-268.",
    expected: {
      citations: 2,
      references: 2,
      matches: 2,
      style_warnings: 0,
      uncited_claims: 0,
    },
    minimums: { style_warnings: 0, uncited_claims: 0 },
  },
  {
    id: "apa-missing-reference-and-uncited-claim",
    citationStyle: "APA 7th",
    bodyText:
      "Working memory capacity predicts reasoning performance (Baddeley, 2003). " +
      "Sleep deprivation reduces next-day recall by roughly forty percent in adults.",
    referencesText:
      "Miller, G. A. (1956). The magical number seven, plus or minus two. Psychological Review, 63(2), 81-97.",
    expected: {
      citations: 1,
      references: 1,
      matches: 1,
      style_warnings: 0,
      uncited_claims: 1,
    },
    minimums: { style_warnings: 0, uncited_claims: 1 },
  },
  {
    id: "apa-orphan-reference",
    citationStyle: "APA 7th",
    bodyText: "Flow states accompany deep concentration (Csikszentmihalyi, 1990).",
    referencesText:
      "Csikszentmihalyi, M. (1990). Flow: The psychology of optimal experience. Harper & Row.\n" +
      "Seligman, M. E. P. (2011). Flourish. Free Press.",
    expected: {
      citations: 1,
      references: 2,
      matches: 1,
      style_warnings: 0,
      uncited_claims: 0,
    },
    minimums: { style_warnings: 0, uncited_claims: 0 },
  },
];

export interface GoldenScore {
  caseId: string;
  score: number;
  passed: boolean;
  sections: Record<keyof AuditCounts, boolean>;
}

export function scoreGoldenCase(
  goldenCase: GoldenCase,
  actual: AuditCounts,
): GoldenScore {
  const sections: Record<keyof AuditCounts, boolean> = {
    citations: actual.citations === goldenCase.expected.citations,
    references: actual.references === goldenCase.expected.references,
    matches: actual.matches === goldenCase.expected.matches,
    style_warnings: actual.style_warnings >= goldenCase.minimums.style_warnings,
    uncited_claims: actual.uncited_claims >= goldenCase.minimums.uncited_claims,
  };
  const values = Object.values(sections);
  const score = values.filter(Boolean).length / values.length;
  return { caseId: goldenCase.id, score, passed: score === 1, sections };
}

export function scoreGoldenSet(
  actualByCaseId: Record<string, AuditCounts>,
): { scores: GoldenScore[]; meanScore: number; passed: boolean } {
  const scores = GOLDEN_CASES.map((goldenCase) =>
    scoreGoldenCase(
      goldenCase,
      actualByCaseId[goldenCase.id] ?? {
        citations: 0,
        references: 0,
        matches: 0,
        style_warnings: 0,
        uncited_claims: 0,
      },
    ),
  );
  const meanScore =
    scores.reduce((sum, entry) => sum + entry.score, 0) / scores.length;
  return { scores, meanScore, passed: scores.every((entry) => entry.passed) };
}
