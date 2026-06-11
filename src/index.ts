/**
 * CLI entry point — full workflow: design subagents → tools → review subagents.
 *
 * Phases 1–4: Requirements, API design, mapping, validation advisor,
 *              integration tools, automation review, final report.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { assertApiKeyWhenNotMocking, config } from "./config.js";
import {
  runDesignPhaseLive,
  runDesignPhaseMock,
  runReviewPhaseLive,
  runReviewPhaseMock,
} from "./orchestrator/runSubagentPipeline.js";
import { WORKFLOW_STEPS } from "./orchestrator/workflowSteps.js";
import { BusinessRequestSchema, type WorkflowResult } from "./schemas/workflow.js";
import { runIntegrationPipeline } from "./tools/runIntegrationPipeline.js";

const DEFAULT_REQUEST_PATH = "examples/sample-request.txt";
const DEFAULT_PAYLOAD_PATH = "examples/sample-form-payload.json";
const OUTPUT_DIR = "output";

function loadText(relativePath: string): string {
  return readFileSync(resolve(process.cwd(), relativePath), "utf-8").trim();
}

function loadJson(relativePath: string): unknown {
  return JSON.parse(readFileSync(resolve(process.cwd(), relativePath), "utf-8"));
}

function parseArgs(): { requestPath: string; payloadPath: string } {
  const args = process.argv.slice(2);
  const requestFlagIndex = args.indexOf("--request");
  const payloadFlagIndex = args.indexOf("--payload");

  return {
    requestPath:
      requestFlagIndex !== -1 && args[requestFlagIndex + 1]
        ? args[requestFlagIndex + 1]
        : DEFAULT_REQUEST_PATH,
    payloadPath:
      payloadFlagIndex !== -1 && args[payloadFlagIndex + 1]
        ? args[payloadFlagIndex + 1]
        : DEFAULT_PAYLOAD_PATH,
  };
}

function deriveWorkflowStatus(result: {
  requirements?: unknown;
  integration?: { validation: { valid: boolean }; crm?: { success: boolean } };
  automationReview?: { goLiveRecommendation: string };
  finalReport?: { overallStatus: string };
}): WorkflowResult["status"] {
  if (!result.requirements) return "error";
  if (result.automationReview?.goLiveRecommendation === "hold") return "partial";
  if (result.finalReport?.overallStatus === "blocked") return "partial";
  if (result.integration && !result.integration.validation.valid) return "partial";
  if (result.integration?.crm && !result.integration.crm.success) return "partial";
  return "success";
}

function writeReportMarkdown(workflowResult: WorkflowResult): void {
  if (!workflowResult.finalReport) return;

  const report = workflowResult.finalReport;
  const lines = [
    "# Integration Workflow Report",
    "",
    "## Executive Summary",
    report.executiveSummary,
    "",
    "## What This Integration Does",
    ...report.whatTheIntegrationDoes.map((item) => `- ${item}`),
    "",
    "## Technical Overview",
    report.technicalOverview,
    "",
    "## Validation & Logging",
    report.validationAndLogging,
    "",
  ];

  if (workflowResult.automationReview) {
    const review = workflowResult.automationReview;
    lines.push(
      "## Automation Review",
      "",
      `**Overall risk:** ${review.overallRisk}`,
      `**Go-live recommendation:** ${review.goLiveRecommendation}`,
      "",
      review.summary,
      "",
      "### Findings",
      ...review.findings.map(
        (f) => `- [${f.severity}] ${f.title}: ${f.recommendation}`
      ),
      ""
    );
  }

  lines.push(
    "## Open Questions for Business",
    ...report.openQuestionsForBusiness.map((q) => `- ${q}`),
    "",
    "## Recommended Next Steps",
    ...report.recommendedNextSteps.map((s) => `- ${s}`),
    "",
    `**Overall status:** ${report.overallStatus}`
  );

  mkdirSync(resolve(process.cwd(), OUTPUT_DIR), { recursive: true });
  const reportPath = resolve(process.cwd(), OUTPUT_DIR, "report.md");
  writeFileSync(reportPath, lines.join("\n"), "utf-8");
  console.log(`\nBusiness report written to: ${reportPath}`);
}

async function main(): Promise<void> {
  assertApiKeyWhenNotMocking();

  const { requestPath, payloadPath } = parseArgs();
  const businessRequestText = loadText(requestPath);
  const formPayload = loadJson(payloadPath);
  const businessRequest = BusinessRequestSchema.parse({ text: businessRequestText });

  console.log("Integration Workflow Assistant — Phase 1–4\n");
  console.log(`Mode: ${config.mockLlm ? "MOCK (no API calls)" : "LIVE (OpenAI API)"}`);
  console.log(`Request file: ${requestPath}`);
  console.log(`Payload file: ${payloadPath}`);
  console.log(`Workflow steps: ${WORKFLOW_STEPS.map((s) => s.id).join(" → ")}\n`);

  console.log("--- Business Request ---");
  console.log(businessRequestText);

  let subagentOutput;
  let integrationResult;

  if (config.mockLlm) {
    // Step 5 first for mock — integration tools run in the middle
    console.log("\n--- Steps 1–4: Design Subagents (mock) ---");
    const designPhase = runDesignPhaseMock(businessRequestText, formPayload);
    console.log(`Requirements: ${designPhase.requirements.sourceSystem} → ${designPhase.requirements.targetSystem}`);
    console.log(`API: ${designPhase.apiDesign.method} ${designPhase.apiDesign.path}`);
    console.log(`Validation rules: ${designPhase.validationAdvisor.validationRules.length}`);

    console.log("\n--- Step 5: Integration Tools (deterministic) ---");
    const integration = runIntegrationPipeline(formPayload);
    console.log(`Validation: ${integration.validation.valid ? "PASS" : "FAIL"}`);
    if (integration.crm) {
      console.log(
        `CRM: ${integration.crm.success ? integration.crm.externalId : integration.crm.message}`
      );
    }
    console.log(`SQL log: ${integration.log.logId} (${integration.log.entry.status})`);

    console.log("\n--- Steps 6–7: Review Subagents (mock) ---");
    const reviewPhase = runReviewPhaseMock(designPhase, integration);
    console.log(`Automation review: ${reviewPhase.automationReview.goLiveRecommendation}`);
    console.log(`Final report: ${reviewPhase.finalReport.overallStatus}`);

    subagentOutput = { ...designPhase, ...reviewPhase };
    integrationResult = integration;
  } else {
    // Live: design phase → tools → review phase
    console.log("\n--- Steps 1–4: Design Subagents (live) ---");
    const designPhase = await runDesignPhaseLive(businessRequestText, formPayload);
    console.log(`Requirements: ${designPhase.requirements.sourceSystem} → ${designPhase.requirements.targetSystem}`);

    console.log("\n--- Step 5: Integration Tools (deterministic) ---");
    const integration = runIntegrationPipeline(formPayload);
    console.log(`Validation: ${integration.validation.valid ? "PASS" : "FAIL"}`);
    console.log(`SQL log: ${integration.log.logId} (${integration.log.entry.status})`);

    console.log("\n--- Steps 6–7: Review Subagents (live) ---");
    const reviewPhase = await runReviewPhaseLive(designPhase, integration);
    console.log(`Automation review: ${reviewPhase.automationReview.goLiveRecommendation}`);

    subagentOutput = { ...designPhase, ...reviewPhase };
    integrationResult = integration;
  }

  const workflowResult: WorkflowResult = {
    status: deriveWorkflowStatus({
      requirements: subagentOutput.requirements,
      integration: integrationResult,
      automationReview: subagentOutput.automationReview,
      finalReport: subagentOutput.finalReport,
    }),
    businessRequest,
    requirements: subagentOutput.requirements,
    apiDesign: subagentOutput.apiDesign,
    dataMapping: subagentOutput.dataMapping,
    validationAdvisor: subagentOutput.validationAdvisor,
    integration: integrationResult,
    automationReview: subagentOutput.automationReview,
    finalReport: subagentOutput.finalReport,
  };

  console.log("\n--- Executive Summary ---");
  console.log(subagentOutput.finalReport.executiveSummary);

  writeReportMarkdown(workflowResult);

  console.log("\n--- Workflow Result (JSON) ---");
  console.log(JSON.stringify(workflowResult, null, 2));
}

main().catch((error: unknown) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
