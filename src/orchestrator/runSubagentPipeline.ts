/**
 * Code-driven subagent pipeline — explicit step order with scoped context.
 *
 * Phase 4 full order (see workflowSteps.ts):
 *   1–4  Design subagents (requirements → validation advisor)
 *   5    Integration tools (caller runs execute_integration_pipeline / runIntegrationPipeline)
 *   6–7  Review subagents (automation review → final report)
 */
import { run } from "@openai/agents";
import {
  apiDesignAgent,
  automationReviewAgent,
  dataMappingAdvisorAgent,
  finalReportAgent,
  requirementsAnalysisAgent,
  validationAdvisorAgent,
} from "../agents/index.js";
import {
  mockApiDesign,
  mockAutomationReview,
  mockDataMapping,
  mockFinalReport,
  mockRequirementsAnalysis,
  mockValidationAdvisor,
} from "../lib/mockFixtures.js";
import {
  ApiDesignSchema,
  AutomationReviewSchema,
  DataMappingSchema,
  FinalReportSchema,
  ValidationAdvisorSchema,
  type ApiDesign,
  type AutomationReview,
  type DataMapping,
  type FinalReport,
  type ValidationAdvisor,
} from "../schemas/subagents.js";
import {
  RequirementsAnalysisSchema,
  type RequirementsAnalysis,
} from "../schemas/workflow.js";
import type { IntegrationPipelineResult } from "../schemas/integration.js";
import {
  buildApiDesignPrompt,
  buildAutomationReviewPrompt,
  buildDataMappingPrompt,
  buildFinalReportPrompt,
  buildRequirementsPrompt,
  buildValidationAdvisorPrompt,
} from "./contextBuilder.js";

export interface SubagentPipelineOutput {
  requirements: RequirementsAnalysis;
  apiDesign: ApiDesign;
  dataMapping: DataMapping;
  validationAdvisor: ValidationAdvisor;
  automationReview: AutomationReview;
  finalReport: FinalReport;
}

async function parseAgentOutput<T>(
  agentName: string,
  result: { finalOutput: unknown },
  schema: { parse: (data: unknown) => T }
): Promise<T> {
  if (result.finalOutput === undefined || result.finalOutput === null) {
    throw new Error(`${agentName} returned no structured output.`);
  }
  return schema.parse(result.finalOutput);
}

/** Design-phase subagents (steps 1–4) — run before integration tools. */
export async function runDesignPhaseLive(
  businessRequestText: string,
  formPayload: unknown
): Promise<Pick<SubagentPipelineOutput, "requirements" | "apiDesign" | "dataMapping" | "validationAdvisor">> {
  const requirements = await parseAgentOutput(
    "RequirementsAnalysis",
    await run(requirementsAnalysisAgent, buildRequirementsPrompt(businessRequestText)),
    RequirementsAnalysisSchema
  );

  const apiDesign = await parseAgentOutput(
    "ApiDesign",
    await run(apiDesignAgent, buildApiDesignPrompt(requirements)),
    ApiDesignSchema
  );

  const dataMapping = await parseAgentOutput(
    "DataMappingAdvisor",
    await run(dataMappingAdvisorAgent, buildDataMappingPrompt(requirements, formPayload)),
    DataMappingSchema
  );

  const validationAdvisor = await parseAgentOutput(
    "ValidationAdvisor",
    await run(
      validationAdvisorAgent,
      buildValidationAdvisorPrompt(requirements, dataMapping, formPayload)
    ),
    ValidationAdvisorSchema
  );

  return { requirements, apiDesign, dataMapping, validationAdvisor };
}

export function runDesignPhaseMock(
  _businessRequestText: string,
  formPayload: unknown
): Pick<SubagentPipelineOutput, "requirements" | "apiDesign" | "dataMapping" | "validationAdvisor"> {
  const dataMapping = mockDataMapping(formPayload);
  return {
    requirements: mockRequirementsAnalysis,
    apiDesign: mockApiDesign,
    dataMapping,
    validationAdvisor: mockValidationAdvisor(dataMapping),
  };
}

/** Review-phase subagents (steps 6–7) — run after integration tools. */
export async function runReviewPhaseLive(
  design: Pick<SubagentPipelineOutput, "requirements" | "apiDesign" | "dataMapping" | "validationAdvisor">,
  integration: IntegrationPipelineResult
): Promise<Pick<SubagentPipelineOutput, "automationReview" | "finalReport">> {
  const automationReview = await parseAgentOutput(
    "AutomationReview",
    await run(
      automationReviewAgent,
      buildAutomationReviewPrompt({ ...design, integration })
    ),
    AutomationReviewSchema
  );

  const finalReport = await parseAgentOutput(
    "FinalReport",
    await run(
      finalReportAgent,
      buildFinalReportPrompt({ ...design, integration, automationReview })
    ),
    FinalReportSchema
  );

  return { automationReview, finalReport };
}

export function runReviewPhaseMock(
  design: Pick<SubagentPipelineOutput, "requirements" | "apiDesign" | "dataMapping" | "validationAdvisor">,
  integration: IntegrationPipelineResult
): Pick<SubagentPipelineOutput, "automationReview" | "finalReport"> {
  const automationReview = mockAutomationReview(integration);
  return {
    automationReview,
    finalReport: mockFinalReport(integration, automationReview),
  };
}

export async function runLiveSubagentPipeline(
  businessRequestText: string,
  formPayload: unknown,
  integration: IntegrationPipelineResult
): Promise<SubagentPipelineOutput> {
  const design = await runDesignPhaseLive(businessRequestText, formPayload);
  const review = await runReviewPhaseLive(design, integration);
  return { ...design, ...review };
}

export function runMockSubagentPipeline(
  businessRequestText: string,
  formPayload: unknown,
  integration: IntegrationPipelineResult
): SubagentPipelineOutput {
  const design = runDesignPhaseMock(businessRequestText, formPayload);
  const review = runReviewPhaseMock(design, integration);
  return { ...design, ...review };
}
