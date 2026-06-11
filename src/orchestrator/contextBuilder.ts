/**
 * Builds scoped context packets for each subagent.
 */
import type { IntegrationPipelineResult } from "../schemas/integration.js";
import type {
  ApiDesign,
  AutomationReview,
  DataMapping,
  ValidationAdvisor,
} from "../schemas/subagents.js";
import type { RequirementsAnalysis } from "../schemas/workflow.js";

export function buildRequirementsPrompt(businessRequestText: string): string {
  return `Extract integration requirements from this business request:\n\n${businessRequestText}`;
}

export function buildApiDesignPrompt(requirements: RequirementsAnalysis): string {
  return `Design the REST API for this integration based on these requirements:\n\n${JSON.stringify(requirements, null, 2)}`;
}

export function buildDataMappingPrompt(
  requirements: RequirementsAnalysis,
  formPayload: unknown
): string {
  const scoped = {
    requirements: {
      sourceSystem: requirements.sourceSystem,
      targetSystem: requirements.targetSystem,
      requiredFields: requirements.requiredFields,
      businessRules: requirements.businessRules,
    },
    sampleFormPayload: formPayload,
  };
  return `Create a field mapping specification for this integration:\n\n${JSON.stringify(scoped, null, 2)}`;
}

export function buildValidationAdvisorPrompt(
  requirements: RequirementsAnalysis,
  dataMapping: DataMapping,
  formPayload: unknown
): string {
  const scoped = {
    businessRules: requirements.businessRules,
    requiredFields: requirements.requiredFields,
    fieldMappings: dataMapping.mappings,
    defaultValues: dataMapping.defaultValues,
    sampleFormPayload: formPayload,
  };
  return `Define validation rules and error messages for this integration:\n\n${JSON.stringify(scoped, null, 2)}`;
}

export interface AutomationReviewContextInput {
  requirements: RequirementsAnalysis;
  apiDesign: ApiDesign;
  dataMapping: DataMapping;
  validationAdvisor: ValidationAdvisor;
  integration: IntegrationPipelineResult;
}

export function buildAutomationReviewPrompt(input: AutomationReviewContextInput): string {
  const curated = {
    systems: {
      source: input.requirements.sourceSystem,
      target: input.requirements.targetSystem,
    },
    apiEndpoint: `${input.apiDesign.method} ${input.apiDesign.path}`,
    mappingCount: input.dataMapping.mappings.length,
    validationRuleCount: input.validationAdvisor.validationRules.length,
    openQuestions: input.requirements.openQuestions,
    executionOutcome: {
      validationPassed: input.integration.validation.valid,
      validationErrors: input.integration.validation.errors,
      crmSuccess: input.integration.crm?.success ?? false,
      crmMessage: input.integration.crm && !input.integration.crm.success
        ? input.integration.crm.message
        : null,
      logStatus: input.integration.log.entry.status,
      externalCrmId: input.integration.log.entry.externalCrmId,
    },
  };
  return `Review this integration workflow for edge cases, gaps, and go-live readiness:\n\n${JSON.stringify(curated, null, 2)}`;
}

export interface FinalReportContextInput {
  requirements: RequirementsAnalysis;
  apiDesign: ApiDesign;
  dataMapping: DataMapping;
  integration: IntegrationPipelineResult;
  automationReview: AutomationReview;
}

export function buildFinalReportPrompt(input: FinalReportContextInput): string {
  const curated = {
    systems: {
      source: input.requirements.sourceSystem,
      target: input.requirements.targetSystem,
    },
    apiEndpoint: `${input.apiDesign.method} ${input.apiDesign.path}`,
    mappingCount: input.dataMapping.mappings.length,
    keyBusinessRules: input.requirements.businessRules.slice(0, 5),
    automationReview: {
      overallRisk: input.automationReview.overallRisk,
      goLiveRecommendation: input.automationReview.goLiveRecommendation,
      topFindings: input.automationReview.findings.slice(0, 5).map((f) => f.title),
    },
    integrationOutcome: {
      validationPassed: input.integration.validation.valid,
      crmSuccess: input.integration.crm?.success ?? false,
      crmId: input.integration.crm?.success ? input.integration.crm.externalId : null,
      logStatus: input.integration.log.entry.status,
      logId: input.integration.log.logId,
    },
    openQuestions: input.requirements.openQuestions,
    validationErrors: input.integration.validation.errors,
  };

  return `Write a business-friendly final report for this integration workflow:\n\n${JSON.stringify(curated, null, 2)}`;
}
