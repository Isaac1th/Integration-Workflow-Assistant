/**
 * Integration tools exposed to the LLM orchestrator via OpenAI Agents SDK `tool()`.
 *
 * PHASE 4 LESSON — SUBAGENT vs TOOL (again, at the orchestrator level):
 *   Subagents (advise_validation) design policy with LLM judgment.
 *   These function tools (validate_lead, execute_integration_pipeline) run exact code.
 *   The orchestrator can call BOTH — specialists for design, tools for execution.
 */
import { tool } from "@openai/agents";
import { z } from "zod";
import { runIntegrationPipeline } from "./runIntegrationPipeline.js";
import { validateLead } from "./validateLead.js";

const FormPayloadSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  country: z.string().optional(),
  company: z.string().optional(),
  leadSource: z.string().optional(),
  notes: z.string().optional(),
}).passthrough();

/**
 * Deterministic validation only — use after validation policy is defined.
 * Returns JSON: { valid, errors[], normalizedLead? }
 */
export const validateLeadTool = tool({
  name: "validate_lead",
  description:
    "Run deterministic validation on a web form lead JSON payload. Returns validation result with errors and normalized lead. Use this to EXECUTE validation, not to design rules.",
  parameters: z.object({
    formPayload: FormPayloadSchema.describe("Web form submission JSON"),
  }),
  async execute({ formPayload }) {
    return JSON.stringify(validateLead(formPayload));
  },
});

/**
 * Full integration execution: validate → map → CRM → SQL log.
 * Use when ready to process a real form submission end-to-end.
 */
export const executeIntegrationPipelineTool = tool({
  name: "execute_integration_pipeline",
  description:
    "Execute the full lead integration pipeline: validate, map to CRM fields, create CRM lead, log to SQL. Returns complete pipeline result as JSON.",
  parameters: z.object({
    formPayload: FormPayloadSchema.describe("Web form submission JSON"),
  }),
  async execute({ formPayload }) {
    return JSON.stringify(runIntegrationPipeline(formPayload));
  },
});

/** Function tools the orchestrator LLM can invoke for deterministic execution. */
export const integrationTools = [validateLeadTool, executeIntegrationPipelineTool];
