/**
 * sqlLogger — DETERMINISTIC TOOL
 *
 * Persists integration attempts to SQLite for audit and troubleshooting.
 * This is what you'd query from an ops dashboard or use during incident review.
 *
 * WHY THIS IS A TOOL:
 *   INSERT with typed columns is exact — no LLM needed to write audit rows.
 */
import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type {
  CrmResult,
  IntegrationLogEntry,
  IntegrationLogStatus,
  SqlLogResult,
  ValidationResult,
} from "../schemas/integration.js";

const DEFAULT_DB_PATH = resolve(process.cwd(), "data", "integration.db");

const CREATE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS integration_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  status TEXT NOT NULL,
  source_system TEXT NOT NULL,
  target_system TEXT NOT NULL,
  external_crm_id TEXT,
  error_summary TEXT,
  request_payload TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

export interface LogIntegrationInput {
  status: IntegrationLogStatus;
  sourceSystem: string;
  targetSystem: string;
  requestPayload: unknown;
  validation?: ValidationResult;
  crm?: CrmResult;
  dbPath?: string;
}

let dbInstance: Database.Database | null = null;
let activeDbPath: string | null = null;

function getDatabase(dbPath: string = DEFAULT_DB_PATH): Database.Database {
  if (dbInstance && activeDbPath === dbPath) return dbInstance;

  mkdirSync(dirname(dbPath), { recursive: true });
  dbInstance = new Database(dbPath);
  activeDbPath = dbPath;
  dbInstance.exec(CREATE_TABLE_SQL);
  return dbInstance;
}

/** Close DB connection — useful in tests. */
export function closeSqlLogger(): void {
  dbInstance?.close();
  dbInstance = null;
  activeDbPath = null;
}

function buildErrorSummary(
  validation?: ValidationResult,
  crm?: CrmResult
): string | null {
  if (validation && !validation.valid) {
    return validation.errors.map((e) => `${e.field}: ${e.message}`).join("; ");
  }
  if (crm && !crm.success) {
    return crm.message;
  }
  return null;
}

export function logIntegration(input: LogIntegrationInput): SqlLogResult {
  const db = getDatabase(input.dbPath);
  const requestPayload = JSON.stringify(input.requestPayload);
  const errorSummary = buildErrorSummary(input.validation, input.crm);
  const externalCrmId =
    input.crm && input.crm.success ? input.crm.externalId : null;

  const insert = db.prepare(`
    INSERT INTO integration_logs
      (status, source_system, target_system, external_crm_id, error_summary, request_payload)
    VALUES
      (@status, @sourceSystem, @targetSystem, @externalCrmId, @errorSummary, @requestPayload)
  `);

  const result = insert.run({
    status: input.status,
    sourceSystem: input.sourceSystem,
    targetSystem: input.targetSystem,
    externalCrmId,
    errorSummary,
    requestPayload,
  });

  const logId = Number(result.lastInsertRowid);
  const row = db
    .prepare(`SELECT * FROM integration_logs WHERE id = ?`)
    .get(logId) as {
    id: number;
    status: string;
    source_system: string;
    target_system: string;
    external_crm_id: string | null;
    error_summary: string | null;
    request_payload: string;
    created_at: string;
  };

  const entry: IntegrationLogEntry = {
    id: row.id,
    status: row.status as IntegrationLogEntry["status"],
    sourceSystem: row.source_system,
    targetSystem: row.target_system,
    externalCrmId: row.external_crm_id,
    errorSummary: row.error_summary,
    requestPayload: row.request_payload,
    createdAt: row.created_at,
  };

  return { logId, entry };
}

/** Returns recent log entries — useful for demos and tests. */
export function getRecentLogs(limit = 10, dbPath?: string): IntegrationLogEntry[] {
  const db = getDatabase(dbPath);
  const rows = db
    .prepare(`SELECT * FROM integration_logs ORDER BY id DESC LIMIT ?`)
    .all(limit) as Array<{
    id: number;
    status: string;
    source_system: string;
    target_system: string;
    external_crm_id: string | null;
    error_summary: string | null;
    request_payload: string;
    created_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    status: row.status as IntegrationLogEntry["status"],
    sourceSystem: row.source_system,
    targetSystem: row.target_system,
    externalCrmId: row.external_crm_id,
    errorSummary: row.error_summary,
    requestPayload: row.request_payload,
    createdAt: row.created_at,
  }));
}
