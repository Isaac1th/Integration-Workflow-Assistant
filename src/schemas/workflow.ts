/**
 * Shared Zod schemas used as contracts between the orchestrator and subagents.
 */
import { z } from "zod";
import { IntegrationPipelineResultSchema } from "./integration.js";
import {
  ApiDesignSchema,
  AutomationReviewSchema,
  DataMappingSchema,
  FinalReportSchema,
  ValidationAdvisorSchema,
} from "./subagents.js";

/** Raw business request — usually natural language from a stakeholder. */
export const BusinessRequestSchema = z.object({
  text: z.string().min(1),
});

export type BusinessRequest = z.infer<typeof BusinessRequestSchema>;

/** Output of the Requirements Analysis subagent. */
export const RequirementsAnalysisSchema = z.object({
  sourceSystem: z.string().describe("System where data originates, e.g. DealerWebForm"),
  targetSystem: z.string().describe("System receiving data, e.g. ZohoCRM"),
  systemsInvolved: z.array(z.string()).describe("All systems touched by this workflow"),
  requiredFields: z.array(z.string()).describe("Fields that must be present for a successful sync"),
  businessRules: z.array(z.string()).describe("Rules inferred from the request"),
  assumptions: z.array(z.string()).describe("Assumptions made because the request was ambiguous"),
  openQuestions: z.array(z.string()).describe("Questions to confirm with stakeholders"),
});

export type RequirementsAnalysis = z.infer<typeof RequirementsAnalysisSchema>;

/** Full workflow result — subagent artifacts + deterministic tool execution. */
export const WorkflowResultSchema = z.object({
  status: z.enum(["success", "partial", "error"]),
  businessRequest: BusinessRequestSchema,
  requirements: RequirementsAnalysisSchema.optional(),
  apiDesign: ApiDesignSchema.optional(),
  dataMapping: DataMappingSchema.optional(),
  validationAdvisor: ValidationAdvisorSchema.optional(),
  integration: IntegrationPipelineResultSchema.optional(),
  automationReview: AutomationReviewSchema.optional(),
  finalReport: FinalReportSchema.optional(),
  errorMessage: z.string().optional(),
});

export type WorkflowResult = z.infer<typeof WorkflowResultSchema>;
