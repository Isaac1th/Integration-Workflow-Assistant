/**
 * Requirements Analysis Subagent
 *
 * ROLE:
 *   Parses messy natural-language business requests into structured integration requirements.
 *
 * WHY THIS IS A SUBAGENT (not a function):
 *   A function needs fully structured input. Stakeholders write requests like
 *   "sync leads from our dealer form" — an LLM extracts systems, fields, rules,
 *   and assumptions from ambiguous language.
 *
 * INPUT CONTRACT:
 *   Only the raw business request text — NOT the full conversation history.
 *
 * OUTPUT CONTRACT:
 *   RequirementsAnalysisSchema (Zod) — typed JSON the orchestrator can merge.
 *
 * WHEN NOT TO USE:
 *   Validating an email format or inserting a SQL row — use deterministic tools instead.
 */
import { Agent } from "@openai/agents";
import { RequirementsAnalysisSchema } from "../schemas/workflow.js";

const REQUIREMENTS_INSTRUCTIONS = `
You are a senior integration analyst at a business applications team.

Your job: read a business request for an automated workflow and extract structured requirements.

Focus on:
- Source system (where data comes from)
- Target system (where data goes, e.g. Zoho CRM)
- All systems involved (including logging, middleware)
- Required data fields
- Business rules (defaults, validation policy, normalization)
- Assumptions you had to make because the request was incomplete
- Open questions to confirm with stakeholders before go-live

Be specific to CRM/integration scenarios. Do not invent API endpoints yet — that is a later step.
`.trim();

/** The specialist LLM agent — narrow instructions, structured output. */
export const requirementsAnalysisAgent = new Agent({
  name: "RequirementsAnalysis",
  instructions: REQUIREMENTS_INSTRUCTIONS,
  outputType: RequirementsAnalysisSchema,
});

export const requirementsAnalysisTool = requirementsAnalysisAgent.asTool({
  toolName: "analyze_requirements",
  toolDescription:
    "Parse a business integration request into systems, fields, business rules, assumptions, and open questions.",
});
