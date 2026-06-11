/**
 * validateLead — DETERMINISTIC TOOL
 *
 * WHY THIS IS A TOOL (not a subagent):
 *   Email format, required fields, and phone normalization have exact rules.
 *   The output must be identical every time for the same input — that is code, not LLM judgment.
 *
 * Business rules implemented:
 *   - Required: firstName, lastName, email, phone, country
 *   - Email must be valid format
 *   - Phone normalized to E.164-ish (+1XXXXXXXXXX for US)
 *   - Country normalized to ISO 3166-1 alpha-2 (e.g. US, not USA)
 *   - leadSource defaults to "Dealer Portal" when empty
 *   - leadSource must be a known enum value when provided
 */
import {
  LEAD_SOURCE_VALUES,
  WebFormLeadSchema,
  type NormalizedLead,
  type WebFormLead,
} from "../schemas/lead.js";
import type { ValidationError, ValidationResult } from "../schemas/integration.js";

const DEFAULT_LEAD_SOURCE = "Dealer Portal";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Map common country names/codes to ISO alpha-2. */
const COUNTRY_ALIASES: Record<string, string> = {
  US: "US",
  USA: "US",
  "UNITED STATES": "US",
  CA: "CA",
  CANADA: "CA",
  UK: "GB",
  GB: "GB",
  "UNITED KINGDOM": "GB",
};

function isNonEmpty(value: string | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function normalizeCountry(raw: string): string | null {
  const key = raw.trim().toUpperCase();
  if (COUNTRY_ALIASES[key]) return COUNTRY_ALIASES[key];
  if (/^[A-Z]{2}$/.test(key)) return key;
  return null;
}

/** Strip non-digits; format US numbers as +1XXXXXXXXXX. */
export function normalizePhone(raw: string, country: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 10) return null;

  if (country === "US" || country === "CA") {
    const national =
      digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
    if (national.length !== 10) return null;
    return `+1${national}`;
  }

  return `+${digits}`;
}

function resolveLeadSource(raw: string | undefined): NormalizedLead["leadSource"] | null {
  const trimmed = raw?.trim() ?? "";
  if (trimmed === "") return DEFAULT_LEAD_SOURCE;

  const match = LEAD_SOURCE_VALUES.find(
    (value) => value.toLowerCase() === trimmed.toLowerCase()
  );
  return match ?? null;
}

export function validateLead(input: unknown): ValidationResult {
  const parsed = WebFormLeadSchema.safeParse(input);
  const errors: ValidationError[] = [];

  if (!parsed.success) {
    return {
      valid: false,
      errors: [{ field: "_form", message: "Invalid form payload shape", code: "INVALID_SHAPE" }],
    };
  }

  const lead: WebFormLead = parsed.data;

  if (!isNonEmpty(lead.firstName)) {
    errors.push({ field: "firstName", message: "First name is required", code: "REQUIRED" });
  }
  if (!isNonEmpty(lead.lastName)) {
    errors.push({ field: "lastName", message: "Last name is required", code: "REQUIRED" });
  }
  if (!isNonEmpty(lead.email)) {
    errors.push({ field: "email", message: "Email is required", code: "REQUIRED" });
  } else if (!EMAIL_REGEX.test(lead.email.trim())) {
    errors.push({ field: "email", message: "Email format is invalid", code: "INVALID_EMAIL" });
  }
  if (!isNonEmpty(lead.phone)) {
    errors.push({ field: "phone", message: "Phone is required", code: "REQUIRED" });
  }
  if (!isNonEmpty(lead.country)) {
    errors.push({ field: "country", message: "Country is required", code: "REQUIRED" });
  }

  const normalizedCountry = isNonEmpty(lead.country)
    ? normalizeCountry(lead.country)
    : null;
  if (isNonEmpty(lead.country) && !normalizedCountry) {
    errors.push({
      field: "country",
      message: "Country must be a 2-letter ISO code (e.g. US, CA, GB)",
      code: "INVALID_COUNTRY",
    });
  }

  const resolvedLeadSource = resolveLeadSource(lead.leadSource);
  if (lead.leadSource?.trim() && !resolvedLeadSource) {
    errors.push({
      field: "leadSource",
      message: `Lead source must be one of: ${LEAD_SOURCE_VALUES.join(", ")}`,
      code: "INVALID_LEAD_SOURCE",
    });
  }

  let normalizedPhone: string | null = null;
  if (isNonEmpty(lead.phone) && normalizedCountry) {
    normalizedPhone = normalizePhone(lead.phone, normalizedCountry);
    if (!normalizedPhone) {
      errors.push({
        field: "phone",
        message: "Phone number is too short or invalid for the given country",
        code: "INVALID_PHONE",
      });
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const normalizedLead: NormalizedLead = {
    firstName: lead.firstName.trim(),
    lastName: lead.lastName.trim(),
    email: lead.email.trim().toLowerCase(),
    phone: normalizedPhone!,
    country: normalizedCountry!,
    company: lead.company?.trim() || undefined,
    leadSource: resolvedLeadSource!,
    notes: lead.notes?.trim() || undefined,
  };

  return { valid: true, errors: [], normalizedLead };
}
