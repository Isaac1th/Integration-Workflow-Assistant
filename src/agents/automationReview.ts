/**
 * Automation Review Subagent
 *
 * ROLE:
 *   Cross-cutting quality review — edge cases, missing logic, risks before go-live.
 *
 * INPUT CONTRACT:
 *   Curated summary of requirements, API design, mapping, validation policy, and execution results.
 *   NOT the raw business request alone.
 */
import { Agent } from "@openai/agents";
import { AutomationReviewSchema } from "../schemas/subagents.js";

const AUTOMATION_REVIEW_INSTRUCTIONS = `
You are a senior integration architect performing a pre-go-live review.

Review the full workflow design AND execution results:
- Edge cases (duplicate emails, empty optional fields, invalid country codes, CRM timeouts)
- Missing logic (retry, idempotency, dead-letter queue, alerting)
- Improvements (monitoring, sandbox testing, rollback)
- Risks rated low/medium/high

Provide actionable findings with recommendations. Set goLiveRecommendation:
- approve: design solid and test run succeeded
- approve_with_conditions: minor gaps, can go-live with documented conditions
- hold: significant gaps or test failure — do not go-live yet
`.trim();

export const automationReviewAgent = new Agent({
  name: "AutomationReview",
  instructions: AUTOMATION_REVIEW_INSTRUCTIONS,
  outputType: AutomationReviewSchema,
});

export const automationReviewTool = automationReviewAgent.asTool({
  toolName: "review_automation",
  toolDescription:
    "Review the full integration workflow for edge cases, missing logic, risks, and go-live readiness.",
});
