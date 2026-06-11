/**
 * Schema for raw web form lead submissions.
 * TOOL LAYER: fully structured input — no LLM needed.
 */
import { z } from "zod";

export const LEAD_SOURCE_VALUES = [
  "Dealer Portal",
  "Website",
  "Trade Show",
  "Referral",
] as const;

export const WebFormLeadSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  phone: z.string(),
  country: z.string(),
  company: z.string().optional(),
  leadSource: z.string().optional(),
  notes: z.string().optional(),
});

export type WebFormLead = z.infer<typeof WebFormLeadSchema>;

/** Lead after validation and normalization — ready for CRM mapping. */
export const NormalizedLeadSchema = z.object({
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().email(),
  phone: z.string(),
  country: z.string().length(2),
  company: z.string().optional(),
  leadSource: z.enum(LEAD_SOURCE_VALUES),
  notes: z.string().optional(),
});

export type NormalizedLead = z.infer<typeof NormalizedLeadSchema>;
