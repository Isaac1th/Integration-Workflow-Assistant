/**
 * Fixture data used when MOCK_LLM=true — lets you learn the architecture without API costs.
 */
import type { IntegrationPipelineResult } from "../schemas/integration.js";
import type {
  ApiDesign,
  AutomationReview,
  DataMapping,
  FinalReport,
  ValidationAdvisor,
} from "../schemas/subagents.js";
import type { RequirementsAnalysis } from "../schemas/workflow.js";

export const mockRequirementsAnalysis: RequirementsAnalysis = {
  sourceSystem: "DealerWebForm",
  targetSystem: "ZohoCRM",
  systemsInvolved: ["DealerWebForm", "ZohoCRM", "SQL Integration Log"],
  requiredFields: ["firstName", "lastName", "email", "phone", "country"],
  businessRules: [
    "Validate email and phone before sending to CRM",
    "Normalize country codes to ISO format",
    'Default leadSource to "Dealer Portal" when missing',
    "Log every integration attempt to SQL with status and external CRM ID",
    "Produce a business-friendly summary for sales ops",
  ],
  assumptions: [
    "Web form submits JSON via HTTPS POST",
    "Zoho CRM Leads module is the target object",
    "SQL logging is for audit and troubleshooting, not primary storage",
  ],
  openQuestions: [
    "Should duplicate emails update an existing lead or reject the submission?",
    "Which Zoho CRM environment (sandbox vs production) is the initial target?",
    "What retention policy applies to integration logs?",
  ],
};

export const mockApiDesign: ApiDesign = {
  method: "POST",
  path: "/integrations/leads",
  description:
    "Accepts a new dealer web form lead, validates it, syncs to Zoho CRM, and logs the result.",
  authentication: {
    type: "Bearer token",
    details:
      "Integration middleware validates a service token from Azure Key Vault before processing.",
  },
  requestBody: {
    contentType: "application/json",
    fields: [
      { name: "firstName", type: "string", required: true, description: "Lead first name" },
      { name: "lastName", type: "string", required: true, description: "Lead last name" },
      { name: "email", type: "string", required: true, description: "Lead email address" },
      { name: "phone", type: "string", required: true, description: "Lead phone number" },
      { name: "country", type: "string", required: true, description: "ISO country code" },
      { name: "company", type: "string", required: false, description: "Company name" },
      { name: "leadSource", type: "string", required: false, description: "Lead source channel" },
      { name: "notes", type: "string", required: false, description: "Free-text notes" },
    ],
  },
  responseBody: {
    successExample: {
      status: "success",
      crmLeadId: "zoho-lead-88421",
      integrationLogId: 1,
    },
    errorResponses: [
      { statusCode: 400, code: "VALIDATION_ERROR", message: "One or more fields failed validation" },
      { statusCode: 401, code: "AUTH_ERROR", message: "Invalid or missing bearer token" },
      { statusCode: 409, code: "DUPLICATE_LEAD", message: "A lead with this email already exists" },
      { statusCode: 500, code: "CRM_ERROR", message: "CRM system unavailable" },
    ],
  },
};

export function mockDataMapping(formPayload: unknown): DataMapping {
  const payload = formPayload as Record<string, unknown>;
  return {
    mappings: [
      { from: "firstName", to: "First_Name", transform: "trim", notes: "Direct map" },
      { from: "lastName", to: "Last_Name", transform: "trim", notes: "Direct map" },
      { from: "email", to: "Email", transform: "lowercase", notes: "Normalize for deduplication" },
      { from: "phone", to: "Phone", transform: "E.164", notes: "Normalize US/CA numbers to +1..." },
      { from: "country", to: "Country", transform: "ISO alpha-2", notes: "Map USA → US" },
      { from: "company", to: "Company", transform: null, notes: "Optional field" },
      { from: "leadSource", to: "Lead_Source", transform: "default if empty", notes: "Default Dealer Portal" },
      { from: "notes", to: "Description", transform: null, notes: "Free text" },
    ],
    defaultValues: [
      {
        field: "Lead_Source",
        value: "Dealer Portal",
        reason: "Business rule when web form leadSource is empty",
      },
    ],
    transformations: [
      "Normalize phone to E.164 before CRM sync",
      "Lowercase email before duplicate check",
      "Convert country aliases (USA) to ISO alpha-2 (US)",
    ],
    unmappedSourceFields: Object.keys(payload).filter(
      (k) => !["firstName", "lastName", "email", "phone", "country", "company", "leadSource", "notes"].includes(k)
    ),
    unmappedTargetFields: ["Owner", "Lead_Status"],
  };
}

export function mockValidationAdvisor(dataMapping: DataMapping): ValidationAdvisor {
  return {
    validationRules: [
      {
        field: "email",
        rule: "Must match standard email format",
        errorMessage: "Please enter a valid email address",
        severity: "error",
      },
      {
        field: "phone",
        rule: "Must normalize to E.164 for US/CA (minimum 10 digits)",
        errorMessage: "Please enter a valid phone number",
        severity: "error",
      },
      {
        field: "country",
        rule: "Must be ISO 3166-1 alpha-2 (e.g. US, CA, GB)",
        errorMessage: "Please select a valid country code",
        severity: "error",
      },
      {
        field: "leadSource",
        rule: 'Default to "Dealer Portal" when empty; must match allowed enum when provided',
        errorMessage: "Lead source is not recognized",
        severity: "error",
      },
      {
        field: "firstName",
        rule: "Required, non-empty after trim",
        errorMessage: "First name is required",
        severity: "error",
      },
      {
        field: "lastName",
        rule: "Required, non-empty after trim",
        errorMessage: "Last name is required",
        severity: "error",
      },
    ],
    crossFieldRules: [
      "Phone normalization depends on country code (US/CA → +1 prefix)",
      "Duplicate email check occurs at CRM layer after validation passes",
    ],
    businessRationale:
      "Validation protects CRM data quality and gives form users clear feedback before sync is attempted.",
    alignmentWithMapping:
      `Validation runs on source form fields (${dataMapping.mappings.map((m) => m.from).join(", ")}) before mapping to CRM fields.`,
  };
}

export function mockAutomationReview(integration: IntegrationPipelineResult): AutomationReview {
  const validationPassed = integration.validation.valid;
  const crmSuccess = integration.crm?.success === true;
  const blocked = !validationPassed || (integration.crm !== undefined && !crmSuccess);

  return {
    overallRisk: blocked ? "medium" : "low",
    findings: [
      {
        category: "edge_case",
        severity: "medium",
        title: "Duplicate email handling",
        description: "CRM rejects duplicate emails but business policy for update vs reject is undecided.",
        recommendation: "Confirm with sales ops before go-live (see open questions).",
      },
      {
        category: "missing_logic",
        severity: blocked ? "high" : "low",
        title: "Retry and idempotency",
        description: "No automatic retry on CRM timeout; duplicate submissions may create duplicate log rows.",
        recommendation: "Add idempotency key on form submission ID for production.",
      },
      {
        category: "improvement",
        severity: "low",
        title: "Monitoring and alerting",
        description: "SQL logs exist but no alert when crm_failed rate exceeds threshold.",
        recommendation: "Add dashboard on integration_logs.status counts.",
      },
    ],
    strengths: [
      "Validation runs before CRM call — failed payloads are logged",
      "Field mapping documented with transforms and defaults",
      "Audit trail in SQL with external CRM ID on success",
    ],
    goLiveRecommendation: blocked ? "hold" : "approve_with_conditions",
    summary: blocked
      ? "Workflow design is sound but sample execution failed — resolve validation or CRM errors before go-live."
      : "Workflow passed sample execution. Approve for sandbox testing with conditions on duplicate-email policy and monitoring.",
  };
}

export function mockFinalReport(
  integration: IntegrationPipelineResult,
  automationReview: AutomationReview
): FinalReport {
  const validationPassed = integration.validation.valid;
  const crmSuccess = integration.crm?.success === true;
  const blocked = !validationPassed || (integration.crm !== undefined && !crmSuccess);

  return {
    executiveSummary: validationPassed
      ? crmSuccess
        ? "The dealer lead integration workflow is designed and a sample submission was validated, synced to Zoho CRM, and logged for audit. Sales ops can review leads in CRM using the returned external ID."
        : "The workflow design is complete and validation passed, but the sample CRM sync did not succeed. Review the integration log before go-live."
      : "The integration workflow design is documented, but the sample submission failed validation. CRM sync was not attempted.",
    whatTheIntegrationDoes: [
      "Receives new leads from the dealer web form via a REST API",
      "Validates required fields, email, phone, and country format",
      "Maps form fields to Zoho CRM Leads module fields",
      "Creates the lead in Zoho CRM when validation passes",
      "Logs every attempt to SQL with status, errors, and CRM ID",
    ],
    technicalOverview:
      "POST /integrations/leads accepts JSON lead data. Middleware validates input, maps to Zoho field names, calls the CRM API, and writes an audit row to integration_logs.",
    validationAndLogging:
      validationPassed
        ? "Sample payload passed validation. Each run is logged to SQL with timestamp, status, and external CRM ID when successful."
        : `Validation failed: ${integration.validation.errors.map((e) => e.message).join("; ")}. Failures are still logged for troubleshooting.`,
    openQuestionsForBusiness: mockRequirementsAnalysis.openQuestions,
    recommendedNextSteps: blocked
      ? ["Fix validation rules or sample data", "Re-run integration test", "Schedule business review"]
      : [
          "Test in Zoho CRM sandbox",
          "Confirm duplicate-email policy with sales ops",
          "Deploy middleware to staging",
          ...(automationReview.goLiveRecommendation === "approve_with_conditions"
            ? ["Address automation review conditions before production"]
            : []),
        ],
    overallStatus: blocked
      ? "blocked"
      : automationReview.goLiveRecommendation === "hold"
        ? "needs_clarification"
        : "ready_for_review",
  };
}
