/**
 * Zod schemas for Phase 3 design subagents.
 * Each subagent returns one of these structured shapes.
 */
import { z } from "zod";

export const ApiErrorSchema = z.object({
  statusCode: z.number(),
  code: z.string(),
  message: z.string(),
});

export const ApiDesignSchema = z.object({
  method: z.enum(["GET", "POST", "PUT", "PATCH"]),
  path: z.string().describe("REST endpoint path, e.g. /integrations/leads"),
  description: z.string().describe("What this endpoint does in plain language"),
  authentication: z.object({
    type: z.string().describe("e.g. Bearer token, OAuth 2.0, API key"),
    details: z.string().describe("How auth is obtained and attached"),
  }),
  requestBody: z.object({
    contentType: z.string(),
    fields: z.array(
      z.object({
        name: z.string(),
        type: z.string(),
        required: z.boolean(),
        description: z.string(),
      })
    ),
  }),
  responseBody: z.object({
    successExample: z.record(z.string(), z.unknown()),
    errorResponses: z.array(ApiErrorSchema),
  }),
});

export type ApiDesign = z.infer<typeof ApiDesignSchema>;

export const FieldMappingEntrySchema = z.object({
  from: z.string().describe("Source field from web form"),
  to: z.string().describe("Target field in CRM"),
  transform: z.string().nullable().describe("Transformation applied, or null if direct copy"),
  notes: z.string().optional(),
});

export const DataMappingSchema = z.object({
  mappings: z.array(FieldMappingEntrySchema),
  defaultValues: z.array(
    z.object({
      field: z.string(),
      value: z.string(),
      reason: z.string(),
    })
  ),
  transformations: z.array(z.string()).describe("Cross-field or formatting rules"),
  unmappedSourceFields: z.array(z.string()).optional(),
  unmappedTargetFields: z.array(z.string()).optional(),
});

export type DataMapping = z.infer<typeof DataMappingSchema>;

export const FinalReportSchema = z.object({
  executiveSummary: z.string().describe("2-4 sentences for sales ops / business stakeholders"),
  whatTheIntegrationDoes: z.array(z.string()).describe("Bullet points of workflow steps"),
  technicalOverview: z.string().describe("Brief technical summary for IT reviewers"),
  validationAndLogging: z.string().describe("How validation and audit logging work"),
  openQuestionsForBusiness: z.array(z.string()),
  recommendedNextSteps: z.array(z.string()),
  overallStatus: z.enum(["ready_for_review", "needs_clarification", "blocked"]),
});

export type FinalReport = z.infer<typeof FinalReportSchema>;

export const ValidationRuleSchema = z.object({
  field: z.string(),
  rule: z.string(),
  errorMessage: z.string(),
  severity: z.enum(["error", "warning"]),
});

export const ValidationAdvisorSchema = z.object({
  validationRules: z.array(ValidationRuleSchema),
  crossFieldRules: z.array(z.string()),
  businessRationale: z.string(),
  alignmentWithMapping: z.string().describe("How validation aligns with the field mapping spec"),
});

export type ValidationAdvisor = z.infer<typeof ValidationAdvisorSchema>;

export const AutomationReviewFindingSchema = z.object({
  category: z.enum(["edge_case", "missing_logic", "improvement", "risk"]),
  severity: z.enum(["low", "medium", "high"]),
  title: z.string(),
  description: z.string(),
  recommendation: z.string(),
});

export const AutomationReviewSchema = z.object({
  overallRisk: z.enum(["low", "medium", "high"]),
  findings: z.array(AutomationReviewFindingSchema),
  strengths: z.array(z.string()),
  goLiveRecommendation: z.enum(["approve", "approve_with_conditions", "hold"]),
  summary: z.string(),
});

export type AutomationReview = z.infer<typeof AutomationReviewSchema>;
