/**
 * Standalone script to exercise deterministic tools without any LLM calls.
 *
 * Usage:
 *   npm run tools
 *   npm run tools -- --payload examples/sample-form-payload-invalid.json
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  closeSqlLogger,
  resetCrmSimulator,
  runIntegrationPipeline,
} from "./tools/runIntegrationPipeline.js";

const DEFAULT_PAYLOAD = "examples/sample-form-payload.json";

function loadJson(relativePath: string): unknown {
  const absolutePath = resolve(process.cwd(), relativePath);
  return JSON.parse(readFileSync(absolutePath, "utf-8"));
}

function parsePayloadPath(): string {
  const args = process.argv.slice(2);
  const flagIndex = args.indexOf("--payload");
  if (flagIndex !== -1 && args[flagIndex + 1]) return args[flagIndex + 1];
  return DEFAULT_PAYLOAD;
}

function main(): void {
  const payloadPath = parsePayloadPath();
  const formPayload = loadJson(payloadPath);

  // Fresh state for repeatable demo runs
  resetCrmSimulator();
  closeSqlLogger();

  console.log("Integration Tools Pipeline — Phase 2\n");
  console.log(`Payload: ${payloadPath}\n`);
  console.log("--- Input ---");
  console.log(JSON.stringify(formPayload, null, 2));
  console.log("\n--- Pipeline: validate → map → CRM → SQL log ---\n");

  const result = runIntegrationPipeline(formPayload, {
    dbPath: resolve(process.cwd(), "data", "integration.db"),
  });

  console.log("--- Validation ---");
  console.log(`Valid: ${result.validation.valid}`);
  if (result.validation.errors.length > 0) {
    for (const err of result.validation.errors) {
      console.log(`  [${err.code}] ${err.field}: ${err.message}`);
    }
  }
  if (result.validation.normalizedLead) {
    console.log("Normalized lead:", JSON.stringify(result.validation.normalizedLead, null, 2));
  }

  if (result.crm) {
    console.log("\n--- CRM Result ---");
    console.log(JSON.stringify(result.crm, null, 2));
  }

  console.log("\n--- SQL Log ---");
  console.log(`Log ID: ${result.log.logId}`);
  console.log(`Status: ${result.log.entry.status}`);
  console.log(`External CRM ID: ${result.log.entry.externalCrmId ?? "—"}`);
  if (result.log.entry.errorSummary) {
    console.log(`Error summary: ${result.log.entry.errorSummary}`);
  }

  console.log("\n--- Full Result (JSON) ---");
  console.log(JSON.stringify(result, null, 2));

  closeSqlLogger();
}

main();
