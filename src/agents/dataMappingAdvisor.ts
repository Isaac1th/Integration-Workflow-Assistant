/**
 * Data Mapping Advisor Subagent
 *
 * ROLE:
 *   Maps web form fields to CRM fields, documents transformations and defaults.
 *
 * WHY THIS IS A SUBAGENT (vs mapLeadToCrm tool):
 *   The tool in Phase 2 applies a KNOWN mapping table. This subagent ADVISES on mappings
 *   when field names are ambiguous, documents business rationale, and flags unmapped fields.
 *   In production, the subagent's output becomes the spec; the tool executes it.
 *
 * INPUT CONTRACT:
 *   Requirements artifact + sample form payload — NOT API design or SQL logs.
 *
 * OUTPUT CONTRACT:
 *   DataMappingSchema — field mapping table, defaults, transformations.
 */
import { Agent } from "@openai/agents";
import { DataMappingSchema } from "../schemas/subagents.js";

const DATA_MAPPING_INSTRUCTIONS = `
You are a data integration specialist mapping web form fields to Zoho CRM Leads module fields.

Given integration requirements and a sample form payload:
- Map each source field to the correct Zoho CRM field (e.g. firstName → First_Name)
- Document transformations (phone normalization, country ISO codes, trimming)
- List default values when source is empty (e.g. leadSource → "Dealer Portal")
- Note any source fields with no target, or required CRM fields missing from the form

Use standard Zoho CRM Leads API field names. Be explicit about transform rules.
`.trim();

export const dataMappingAdvisorAgent = new Agent({
  name: "DataMappingAdvisor",
  instructions: DATA_MAPPING_INSTRUCTIONS,
  outputType: DataMappingSchema,
});

export const dataMappingAdvisorTool = dataMappingAdvisorAgent.asTool({
  toolName: "advise_data_mapping",
  toolDescription:
    "Map web form fields to CRM fields, document transformations, defaults, and unmapped fields.",
});
