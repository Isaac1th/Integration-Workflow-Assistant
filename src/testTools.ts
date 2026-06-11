/**
 * Verifies deterministic tools with valid, invalid, and duplicate scenarios.
 * Run: npm run test:tools
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  closeSqlLogger,
  createCrmLead,
  crmLeadExists,
  mapLeadToCrm,
  resetCrmSimulator,
  runIntegrationPipeline,
  validateLead,
} from "./tools/runIntegrationPipeline.js";

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string): void {
  if (condition) {
    passed++;
    console.log(`  PASS: ${message}`);
  } else {
    failed++;
    console.error(`  FAIL: ${message}`);
  }
}

function runTests(): void {
  const tempDir = mkdtempSync(join(tmpdir(), "integration-tools-"));
  const dbPath = join(tempDir, "test.db");

  try {
    console.log("\n=== validateLead ===\n");

    const valid = validateLead({
      firstName: "Alex",
      lastName: "Rivera",
      email: "alex@example.com",
      phone: "(555) 012-3456",
      country: "US",
      leadSource: "",
    });
    assert(valid.valid === true, "valid lead passes");
    assert(valid.normalizedLead?.leadSource === "Dealer Portal", "empty leadSource defaults to Dealer Portal");
    assert(valid.normalizedLead?.phone === "+15550123456", "US phone normalized to E.164");

    const invalid = validateLead({
      firstName: "Jamie",
      lastName: "Lee",
      email: "not-an-email",
      phone: "123",
      country: "USA",
      leadSource: "Unknown Source XYZ",
    });
    assert(invalid.valid === false, "invalid lead fails");
    assert(invalid.errors.length >= 3, "multiple validation errors returned");

    console.log("\n=== crmSimulator ===\n");
    resetCrmSimulator();

    const mapped = mapLeadToCrm(valid.normalizedLead!);
    const created = createCrmLead(mapped);
    assert(created.success === true, "CRM create succeeds");
    assert(crmLeadExists("alex@example.com"), "CRM stores lead by email");

    const duplicate = createCrmLead(mapped);
    assert(duplicate.success === false && duplicate.status === "duplicate", "duplicate email rejected");

    console.log("\n=== runIntegrationPipeline ===\n");
    resetCrmSimulator();
    closeSqlLogger();

    const pipeline = runIntegrationPipeline(
      {
        firstName: "Sam",
        lastName: "Chen",
        email: "sam.chen@example.com",
        phone: "555-987-6543",
        country: "US",
        company: "Chen Audio",
        leadSource: "Website",
      },
      { dbPath }
    );
    assert(pipeline.validation.valid === true, "pipeline validates valid payload");
    assert(pipeline.crm?.success === true, "pipeline creates CRM lead");
    assert(pipeline.log.entry.status === "success", "pipeline logs success");
    assert(pipeline.log.entry.externalCrmId !== null, "log stores external CRM ID");

    resetCrmSimulator();
    closeSqlLogger();

    const badPipeline = runIntegrationPipeline(
      { firstName: "", lastName: "X", email: "bad", phone: "1", country: "ZZ" },
      { dbPath }
    );
    assert(badPipeline.validation.valid === false, "pipeline handles validation failure");
    assert(badPipeline.log.entry.status === "validation_failed", "validation failure logged");
    assert(badPipeline.crm === undefined, "CRM not called when validation fails");

    console.log(`\n=== Results: ${passed} passed, ${failed} failed ===\n`);
  } finally {
    closeSqlLogger();
    rmSync(tempDir, { recursive: true, force: true });
  }

  if (failed > 0) process.exit(1);
}

runTests();
