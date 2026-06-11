/**
 * Chains deterministic integration tools: validate → map → CRM → SQL log.
 *
 * SUBAGENT vs TOOL LESSON:
 *   This pipeline runs entirely in code. No LLM calls. Subagents (Phase 1+) design
 *   and explain the workflow; tools execute it reliably.
 */
import type { IntegrationPipelineResult } from "../schemas/integration.js";
import { createCrmLead } from "./crmSimulator.js";
import { mapLeadToCrm } from "./mapLeadToCrm.js";
import { logIntegration } from "./sqlLogger.js";
import { validateLead } from "./validateLead.js";

export interface RunIntegrationPipelineOptions {
  sourceSystem?: string;
  targetSystem?: string;
  dbPath?: string;
  crmAuthToken?: string;
}

const DEFAULT_SOURCE = "DealerWebForm";
const DEFAULT_TARGET = "ZohoCRM";

export function runIntegrationPipeline(
  formPayload: unknown,
  options: RunIntegrationPipelineOptions = {}
): IntegrationPipelineResult {
  const sourceSystem = options.sourceSystem ?? DEFAULT_SOURCE;
  const targetSystem = options.targetSystem ?? DEFAULT_TARGET;

  const validation = validateLead(formPayload);

  if (!validation.valid || !validation.normalizedLead) {
    const log = logIntegration({
      status: "validation_failed",
      sourceSystem,
      targetSystem,
      requestPayload: formPayload,
      validation,
      dbPath: options.dbPath,
    });
    return { validation, log };
  }

  const crmPayload = mapLeadToCrm(validation.normalizedLead);
  const crm = createCrmLead(crmPayload, { authToken: options.crmAuthToken });

  if (!crm.success) {
    const log = logIntegration({
      status: "crm_failed",
      sourceSystem,
      targetSystem,
      requestPayload: formPayload,
      validation,
      crm,
      dbPath: options.dbPath,
    });
    return { validation, crm, log };
  }

  const log = logIntegration({
    status: "success",
    sourceSystem,
    targetSystem,
    requestPayload: formPayload,
    validation,
    crm,
    dbPath: options.dbPath,
  });

  return { validation, crm, log };
}

export { validateLead } from "./validateLead.js";
export { mapLeadToCrm } from "./mapLeadToCrm.js";
export { createCrmLead, resetCrmSimulator, crmLeadExists } from "./crmSimulator.js";
export { logIntegration, getRecentLogs, closeSqlLogger } from "./sqlLogger.js";
