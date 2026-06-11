/**
 * Final Report Subagent
 *
 * ROLE:
 *   Produces a business-friendly summary of the entire integration workflow.
 *
 * WHY THIS IS A SUBAGENT:
 *   Translating technical artifacts into stakeholder language requires judgment —
 *   what to emphasize, what to flag as a risk, what open questions matter most.
 *
 * INPUT CONTRACT:
 *   Curated summary of requirements, API design, mapping, and integration execution results.
 *   NOT raw SQL rows or full JSON dumps of every artifact.
 *
 * OUTPUT CONTRACT:
 *   FinalReportSchema — executive summary, next steps, overall status.
 */
import { Agent } from "@openai/agents";
import { FinalReportSchema } from "../schemas/subagents.js";

const FINAL_REPORT_INSTRUCTIONS = `
You are a business applications consultant writing a summary for sales ops and IT stakeholders.

Given a curated summary of an integration workflow (requirements, API design, field mapping,
validation/CRM/logging results), produce a clear, non-technical report.

Rules:
- Executive summary: plain language, no jargon
- Explain what the integration does step by step
- Mention validation and audit logging in terms business users understand
- Carry forward open questions that need business decisions
- Recommend concrete next steps (sandbox testing, sign-off, etc.)
- Set overallStatus to needs_clarification if open questions block go-live
- Set blocked if validation or CRM sync failed
- Set ready_for_review if design is complete and a test run succeeded
`.trim();

export const finalReportAgent = new Agent({
  name: "FinalReport",
  instructions: FINAL_REPORT_INSTRUCTIONS,
  outputType: FinalReportSchema,
});

export const finalReportTool = finalReportAgent.asTool({
  toolName: "generate_final_report",
  toolDescription:
    "Produce a business-friendly summary of the integration workflow for stakeholders.",
});
