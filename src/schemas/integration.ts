/**
 * Schemas for validation, CRM, and SQL logging tool outputs.
 */
import { z } from "zod";
import { NormalizedLeadSchema } from "./lead.js";

export const ValidationErrorSchema = z.object({
  field: z.string(),
  message: z.string(),
  code: z.string(),
});

export type ValidationError = z.infer<typeof ValidationErrorSchema>;

export const ValidationResultSchema = z.object({
  valid: z.boolean(),
  errors: z.array(ValidationErrorSchema),
  normalizedLead: NormalizedLeadSchema.optional(),
});

export type ValidationResult = z.infer<typeof ValidationResultSchema>;

/** Zoho CRM Leads module field names (simulated). */
export const CrmLeadPayloadSchema = z.object({
  First_Name: z.string(),
  Last_Name: z.string(),
  Email: z.string().email(),
  Phone: z.string(),
  Country: z.string(),
  Company: z.string().optional(),
  Lead_Source: z.string(),
  Description: z.string().optional(),
});

export type CrmLeadPayload = z.infer<typeof CrmLeadPayloadSchema>;

export const CrmSuccessSchema = z.object({
  success: z.literal(true),
  externalId: z.string(),
  status: z.literal("created"),
  message: z.string(),
});

export const CrmFailureSchema = z.object({
  success: z.literal(false),
  status: z.enum(["duplicate", "invalid_payload", "auth_error", "server_error"]),
  message: z.string(),
  errorCode: z.string().optional(),
});

export const CrmResultSchema = z.discriminatedUnion("success", [
  CrmSuccessSchema,
  CrmFailureSchema,
]);

export type CrmResult = z.infer<typeof CrmResultSchema>;

export const IntegrationLogStatusSchema = z.enum([
  "success",
  "validation_failed",
  "crm_failed",
  "error",
]);

export type IntegrationLogStatus = z.infer<typeof IntegrationLogStatusSchema>;

export const IntegrationLogEntrySchema = z.object({
  id: z.number(),
  status: IntegrationLogStatusSchema,
  sourceSystem: z.string(),
  targetSystem: z.string(),
  externalCrmId: z.string().nullable(),
  errorSummary: z.string().nullable(),
  requestPayload: z.string(),
  createdAt: z.string(),
});

export type IntegrationLogEntry = z.infer<typeof IntegrationLogEntrySchema>;

export const SqlLogResultSchema = z.object({
  logId: z.number(),
  entry: IntegrationLogEntrySchema,
});

export type SqlLogResult = z.infer<typeof SqlLogResultSchema>;

export const IntegrationPipelineResultSchema = z.object({
  validation: ValidationResultSchema,
  crm: CrmResultSchema.optional(),
  log: SqlLogResultSchema,
});

export type IntegrationPipelineResult = z.infer<typeof IntegrationPipelineResultSchema>;
