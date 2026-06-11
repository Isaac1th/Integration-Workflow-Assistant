/**
 * mapLeadToCrm — DETERMINISTIC TOOL
 *
 * Maps normalized web form fields to Zoho CRM Leads module field names.
 * Phase 3 will add a Data Mapping *subagent* for ambiguous mappings; this tool
 * handles the straightforward, known mapping table.
 */
import type { NormalizedLead } from "../schemas/lead.js";
import type { CrmLeadPayload } from "../schemas/integration.js";

export function mapLeadToCrm(lead: NormalizedLead): CrmLeadPayload {
  return {
    First_Name: lead.firstName,
    Last_Name: lead.lastName,
    Email: lead.email,
    Phone: lead.phone,
    Country: lead.country,
    Company: lead.company,
    Lead_Source: lead.leadSource,
    Description: lead.notes,
  };
}
