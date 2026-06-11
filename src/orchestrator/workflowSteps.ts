/**
 * Explicit workflow step order for the Integration Workflow Assistant.
 *
 * WHY THIS FILE EXISTS:
 * Production integrations should not rely on an LLM guessing step order every time.
 * Code owns the sequence; subagents handle judgment within each step.
 */
export const WORKFLOW_STEPS = [
  {
    id: "requirements",
    type: "subagent" as const,
    name: "RequirementsAnalysis",
    context: "Business request text only",
  },
  {
    id: "api_design",
    type: "subagent" as const,
    name: "ApiDesign",
    context: "Requirements artifact only",
  },
  {
    id: "data_mapping",
    type: "subagent" as const,
    name: "DataMappingAdvisor",
    context: "Requirements + sample form payload",
  },
  {
    id: "validation_advisor",
    type: "subagent" as const,
    name: "ValidationAdvisor",
    context: "Requirements + mapping + sample payload",
  },
  {
    id: "integration_pipeline",
    type: "tool" as const,
    name: "execute_integration_pipeline",
    context: "Form payload — deterministic code execution",
  },
  {
    id: "automation_review",
    type: "subagent" as const,
    name: "AutomationReview",
    context: "Curated summary of all design + execution artifacts",
  },
  {
    id: "final_report",
    type: "subagent" as const,
    name: "FinalReport",
    context: "Curated summary including automation review findings",
  },
] as const;

export type WorkflowStepId = (typeof WORKFLOW_STEPS)[number]["id"];
