/**
 * Integration Workflow Orchestrator (Main Agent)
 *
 * Phase 4: Registers ALL subagents (as tools) AND deterministic integration tools.
 *
 * ORCHESTRATOR TOOL REGISTRY:
 *   - Subagents via agent.asTool()  → LLM specialists (design, review, report)
 *   - Functions via tool()          → deterministic execution (validate, pipeline)
 *
 * The orchestrator LLM can delegate design to specialists and execution to code tools.
 * The CLI uses runSubagentPipeline.ts for reliable code-driven step order.
 */
import { Agent } from "@openai/agents";
import { allSubagentTools } from "../agents/index.js";
import { integrationTools } from "../tools/integrationTools.js";

const ORCHESTRATOR_INSTRUCTIONS = `
You are the Integration Workflow Orchestrator for a business applications team.

When processing a lead integration workflow, delegate in this order:

DESIGN (subagent tools — LLM specialists):
1. analyze_requirements — parse business request text
2. design_api — REST endpoint from requirements
3. advise_data_mapping — field mapping from requirements + sample payload
4. advise_validation — validation policy from mapping + payload (does NOT execute checks)

EXECUTE (function tools — deterministic code):
5. validate_lead — run validation code on form JSON (optional quick check)
6. execute_integration_pipeline — full validate → CRM → SQL pipeline

REVIEW (subagent tools):
7. review_automation — edge cases, gaps, go-live readiness
8. generate_final_report — business-friendly summary for stakeholders

Rules:
- Use subagent tools for design and review — do not invent requirements or mappings yourself.
- Use validate_lead / execute_integration_pipeline to RUN integration — do not pretend to call CRM.
- Pass scoped context only (see each tool description).
- After execute_integration_pipeline, call review_automation then generate_final_report.
`.trim();

/** Main agent — subagents + deterministic integration tools. */
export const integrationOrchestrator = new Agent({
  name: "IntegrationWorkflowOrchestrator",
  instructions: ORCHESTRATOR_INSTRUCTIONS,
  tools: [...allSubagentTools, ...integrationTools],
});
