/**
 * API Design Subagent
 *
 * ROLE:
 *   Designs the REST API endpoint that receives web form submissions and triggers the workflow.
 *
 * WHY THIS IS A SUBAGENT:
 *   Auth approach, error models, and endpoint naming involve tradeoffs that depend on
 *   business context — not a single deterministic answer.
 *
 * INPUT CONTRACT:
 *   Structured requirements only — NOT the raw business request, NOT CRM results.
 *
 * OUTPUT CONTRACT:
 *   ApiDesignSchema — endpoint, auth, request/response shapes, error codes.
 */
import { Agent } from "@openai/agents";
import { ApiDesignSchema } from "../schemas/subagents.js";

const API_DESIGN_INSTRUCTIONS = `
You are a senior API architect for business integration workflows.

Given structured integration requirements, design a REST API endpoint that:
- Accepts incoming lead data from the source system (e.g. dealer web form)
- Uses appropriate authentication for a B2B integration (Bearer token or OAuth is typical)
- Defines clear request and response JSON shapes
- Lists realistic HTTP error responses (400 validation, 401 auth, 409 duplicate, 500 server)

Target audience: middleware developers and integration engineers.
Use Zoho CRM lead-sync scenarios as reference. Path should be RESTful, e.g. POST /integrations/leads.
Do not write implementation code — design the contract only.
`.trim();

export const apiDesignAgent = new Agent({
  name: "ApiDesign",
  instructions: API_DESIGN_INSTRUCTIONS,
  outputType: ApiDesignSchema,
});

export const apiDesignTool = apiDesignAgent.asTool({
  toolName: "design_api",
  toolDescription:
    "Design the REST API endpoint, authentication, request/response payloads, and error handling for the integration.",
});
