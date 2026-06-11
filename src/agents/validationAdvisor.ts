/**
 * Validation Advisor Subagent
 *
 * ROLE:
 *   Defines validation policy and human-readable error messages — does NOT run validation.
 *
 * SUBAGENT vs TOOL:
 *   This subagent decides WHAT to validate and HOW to explain failures to business users.
 *   The validate_lead tool (deterministic) actually executes the checks.
 */
import { Agent } from "@openai/agents";
import { ValidationAdvisorSchema } from "../schemas/subagents.js";

const VALIDATION_ADVISOR_INSTRUCTIONS = `
You are a data quality specialist for CRM integrations.

Given field mapping specifications and sample form data, define validation rules:
- Required fields, email format, phone format, country codes, lead source enums
- Human-readable error messages suitable for web form users or ops dashboards
- Cross-field rules (e.g. phone format depends on country)
- How validation aligns with the mapping spec

Do NOT execute validation — document the policy. The validate_lead tool implements rules in code.
`.trim();

export const validationAdvisorAgent = new Agent({
  name: "ValidationAdvisor",
  instructions: VALIDATION_ADVISOR_INSTRUCTIONS,
  outputType: ValidationAdvisorSchema,
});

export const validationAdvisorTool = validationAdvisorAgent.asTool({
  toolName: "advise_validation",
  toolDescription:
    "Define validation rules, error messages, and cross-field checks for the lead integration. Does not execute validation.",
});
