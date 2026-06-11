/**
 * Shared TypeScript types for context passed between orchestrator and subagents.
 */
import type { IntegrationPipelineResult } from "../schemas/integration.js";
import type {
  ApiDesign,
  AutomationReview,
  DataMapping,
  FinalReport,
  ValidationAdvisor,
} from "../schemas/subagents.js";
import type { BusinessRequest, RequirementsAnalysis } from "../schemas/workflow.js";

export interface IntegrationContext {
  mockLlm: boolean;
}

/** Accumulator for artifacts produced during the workflow. */
export interface WorkflowContext {
  businessRequest: BusinessRequest;
  requirements?: RequirementsAnalysis;
  apiDesign?: ApiDesign;
  dataMapping?: DataMapping;
  validationAdvisor?: ValidationAdvisor;
  integration?: IntegrationPipelineResult;
  automationReview?: AutomationReview;
  finalReport?: FinalReport;
}

export interface RequirementsAnalysisInput {
  businessRequestText: string;
}

export interface ApiDesignInput {
  requirements: RequirementsAnalysis;
}

export interface DataMappingInput {
  requirements: RequirementsAnalysis;
  sampleFormPayload: unknown;
}

export interface ValidationAdvisorInput {
  requirements: RequirementsAnalysis;
  dataMapping: DataMapping;
  sampleFormPayload: unknown;
}

export interface AutomationReviewInput {
  requirements: RequirementsAnalysis;
  apiDesign: ApiDesign;
  dataMapping: DataMapping;
  validationAdvisor: ValidationAdvisor;
  integration: IntegrationPipelineResult;
}

export interface FinalReportInput {
  requirements: RequirementsAnalysis;
  apiDesign: ApiDesign;
  dataMapping: DataMapping;
  integration: IntegrationPipelineResult;
  automationReview: AutomationReview;
}
