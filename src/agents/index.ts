/**
 * Barrel export — all subagents registered as orchestrator tools.
 */
export { requirementsAnalysisAgent, requirementsAnalysisTool } from "./requirementsAnalysis.js";
export { apiDesignAgent, apiDesignTool } from "./apiDesign.js";
export { dataMappingAdvisorAgent, dataMappingAdvisorTool } from "./dataMappingAdvisor.js";
export { validationAdvisorAgent, validationAdvisorTool } from "./validationAdvisor.js";
export { automationReviewAgent, automationReviewTool } from "./automationReview.js";
export { finalReportAgent, finalReportTool } from "./finalReport.js";

import { apiDesignTool } from "./apiDesign.js";
import { automationReviewTool } from "./automationReview.js";
import { dataMappingAdvisorTool } from "./dataMappingAdvisor.js";
import { finalReportTool } from "./finalReport.js";
import { requirementsAnalysisTool } from "./requirementsAnalysis.js";
import { validationAdvisorTool } from "./validationAdvisor.js";

/** All subagent tools for the main orchestrator (manager model). */
export const allSubagentTools = [
  requirementsAnalysisTool,
  apiDesignTool,
  dataMappingAdvisorTool,
  validationAdvisorTool,
  automationReviewTool,
  finalReportTool,
];
