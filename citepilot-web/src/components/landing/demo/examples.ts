import type { AnalysisCheck, AuditResponse } from "@/lib/types";

/**
 * Worked examples for the marketing demo.
 *
 * Each example is a snapshot of what the production audit actually returns
 * for this exact text in the dashboard (APA 7th, whole document), captured
 * from citepilot.formatlyapp.com/dashboard. The demo renders the dashboard's
 * own ManuscriptEditorWorkspace with this AuditResponse, so components,
 * styles, findings, interactions and sample data cannot drift apart: the
 * same suggestionAdapter, canvas, summary, findings feed and export suite
 * run here as in the app. Nothing is generated or verified at runtime, and
 * no finding is hand-authored for marketing effect.
 */
export interface DemoExample {
  id: string;
  name: string;
  blurb: string;
  text: string;
  auditData: AuditResponse;
}

const DOI_MESSAGE =
  "The reference is missing a DOI or URL, which APA 7th requires for journal articles and other digital sources.";
const DOI_SUGGESTION = "Add the DOI or URL for the paper."; const COMPLETED_CHECKS: AnalysisCheck[] = [{ name: "citations", label: "Citations", status: "completed" }, { name: "references", label: "References", status: "completed" }, { name: "uncited_claims", label: "Uncited claims", status: "completed" }, { name: "verification", label: "Reference verification", status: "completed" }, { name: "matching", label: "Citation matching", status: "completed" }, { name: "style", label: "Style", status: "completed" }];
const DOI_EDUCATIONAL =
  "Include the DOI or URL at the end of the reference to ensure digital traceability.";

export const DEMO_EXAMPLES: DemoExample[] = [
  {
    id: "sequence-models",
    name: "Sequence models",
    blurb: "A citation year, a missing comma, an uncited result, and two references without DOIs.",
    text: [
      "Introduction",
      "",
      "Sequence models reshaped natural language processing (Vaswani et al. 2017). In our evaluation, accuracy improved by 42.8% after the pipeline change.",
      "",
      "Transformer architectures remain the default for transfer learning (Devlin et al., 2019).",
      "",
      "References",
      "",
      "Devlin, J., Chang, M.-W., Lee, K., & Toutanova, K. (2018). BERT: Pre-training of deep bidirectional transformers. NAACL.",
      "He, K., Zhang, X., Ren, S., & Sun, J. (2016). Deep residual learning for image recognition. CVPR.",
    ].join("\n"),
    auditData: {
      status: "completed",
      citation_style: "apa7", checks: COMPLETED_CHECKS,
      citations: [
        {
          raw_text: "(Devlin et al., 2019)",
          status: "matched",
          issues: [
            {
              code: "CITATION_YEAR_MISMATCH",
              message: "Citation year 2019 does not match reference year 2018",
            },
          ],
        },
      ],
      style_warnings: [
        {
          code: "MISSING_COMMA_IN_CITATION",
          message:
            "Parenthetical citation is missing a comma between the author name and the year, as required by APA 7th style.",
          target_text: "(Vaswani et al. 2017)",
          suggestion: "Change to (Vaswani et al., 2017)",
          educational_context:
            "Use a comma between the author and the year in parenthetical citations.",
        },
        {
          code: "MISSING_DOI_OR_URL",
          message: DOI_MESSAGE,
          target_text:
            "Devlin, J., Chang, M.-W., Lee, K., & Toutanova, K. (2018). BERT: Pre-training of deep bidirectional transformers. NAACL.",
          suggestion: DOI_SUGGESTION,
          educational_context: DOI_EDUCATIONAL,
        },
        {
          code: "MISSING_DOI_OR_URL",
          message: DOI_MESSAGE,
          target_text:
            "He, K., Zhang, X., Ren, S., & Sun, J. (2016). Deep residual learning for image recognition. CVPR.",
          suggestion: DOI_SUGGESTION,
          educational_context: DOI_EDUCATIONAL,
        },
      ],
      uncited_claims: [
        {
          claim_text:
            "In our evaluation, accuracy improved by 42.8% after the pipeline change.",
        },
      ],
      references: [
        {
          raw_entry:
            "Devlin, J., Chang, M.-W., Lee, K., & Toutanova, K. (2018). BERT: Pre-training of deep bidirectional transformers. NAACL.",
          status: "cited",
        },
        {
          raw_entry:
            "He, K., Zhang, X., Ren, S., & Sun, J. (2016). Deep residual learning for image recognition. CVPR.",
          status: "orphaned",
        },
      ],
    },
  },
  {
    id: "patient-adherence",
    name: "Patient adherence",
    blurb: "A citation year that disagrees with its reference, an uncited result, and two references without DOIs.",
    text: [
      "Methods",
      "",
      "We analysed 1,204 patient records collected between 2015 and 2020. Participants were grouped by treatment arm (Okafor et al., 2020).",
      "",
      "Reported adherence reached 88.5% across both cohorts.",
      "",
      "References",
      "",
      "Okafor, J., Adeyemi, T., & Bello, A. (2019). Adherence patterns in outpatient care. Journal of Clinical Practice.",
      "Nguyen, P. (2017). A framework for longitudinal cohort design. Epidemiology Today.",
    ].join("\n"),
    auditData: {
      status: "completed",
      citation_style: "apa7", checks: COMPLETED_CHECKS,
      citations: [],
      style_warnings: [
        {
          code: "CITATION_YEAR_MISMATCH",
          message:
            "The year in the in-text citation does not match the year provided in the reference list entry.",
          target_text: "(Okafor et al., 2020)",
          suggestion:
            "Change the citation year to 2019 to match the reference list entry.",
        },
        {
          code: "MISSING_DOI_OR_URL",
          message: DOI_MESSAGE,
          target_text:
            "Okafor, J., Adeyemi, T., & Bello, A. (2019). Adherence patterns in outpatient care. Journal of Clinical Practice.",
          suggestion: DOI_SUGGESTION,
          educational_context: DOI_EDUCATIONAL,
        },
        {
          code: "MISSING_DOI_OR_URL",
          message: DOI_MESSAGE,
          target_text:
            "Nguyen, P. (2017). A framework for longitudinal cohort design. Epidemiology Today.",
          suggestion: DOI_SUGGESTION,
          educational_context: DOI_EDUCATIONAL,
        },
      ],
      uncited_claims: [
        {
          claim_text: "Reported adherence reached 88.5% across both cohorts.",
        },
      ],
      references: [
        {
          raw_entry:
            "Okafor, J., Adeyemi, T., & Bello, A. (2019). Adherence patterns in outpatient care. Journal of Clinical Practice.",
          status: "cited",
        },
        {
          raw_entry:
            "Nguyen, P. (2017). A framework for longitudinal cohort design. Epidemiology Today.",
          status: "orphaned",
        },
      ],
    },
  },
];
