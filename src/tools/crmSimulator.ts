/**
 * crmSimulator — DETERMINISTIC TOOL
 *
 * Simulates POST /crm/v2/Leads (Zoho CRM-style) without real HTTP or API keys.
 *
 * WHY THIS IS A TOOL:
 *   Given a valid payload, success/failure is deterministic (duplicate check, schema validation).
 *   In production you would swap this module for a real HTTP client — same interface.
 */
import { CrmLeadPayloadSchema, type CrmLeadPayload, type CrmResult } from "../schemas/integration.js";

/** In-memory store simulating CRM records — resets when process restarts. */
const createdLeads = new Map<string, string>();

let nextLeadId = 88421;

export interface CrmSimulatorOptions {
  /** Simulate auth failure when token is missing or invalid. */
  authToken?: string;
}

export function resetCrmSimulator(): void {
  createdLeads.clear();
  nextLeadId = 88421;
}

/**
 * Simulates creating a lead in Zoho CRM.
 * Returns duplicate error if the same email was already submitted in this session.
 */
export function createCrmLead(
  payload: CrmLeadPayload,
  options: CrmSimulatorOptions = {}
): CrmResult {
  const token = options.authToken ?? "mock-valid-token";
  if (!token || token === "invalid") {
    return {
      success: false,
      status: "auth_error",
      message: "Invalid or missing CRM OAuth token",
      errorCode: "AUTH_001",
    };
  }

  const parsed = CrmLeadPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      status: "invalid_payload",
      message: "CRM payload failed schema validation",
      errorCode: "PAYLOAD_001",
    };
  }

  const emailKey = parsed.data.Email.toLowerCase();
  if (createdLeads.has(emailKey)) {
    return {
      success: false,
      status: "duplicate",
      message: `Lead with email ${parsed.data.Email} already exists in CRM`,
      errorCode: "DUPLICATE_001",
    };
  }

  const externalId = `zoho-lead-${nextLeadId++}`;
  createdLeads.set(emailKey, externalId);

  return {
    success: true,
    externalId,
    status: "created",
    message: `Lead created successfully in Zoho CRM (${externalId})`,
  };
}

/** For tests: check whether an email exists in the mock CRM. */
export function crmLeadExists(email: string): boolean {
  return createdLeads.has(email.toLowerCase());
}
