# Integration Workflow Assistant

Phase 1: **Requirements Analysis subagent**  
Phase 2: **Deterministic tools (validate, mock CRM, SQL log)**  
Phase 3: **API design, data mapping advisor, final report subagents**  
Phase 4: **Validation advisor, automation review, orchestrator + integration tools**

## Architecture (Phase 4)

```
Business Request
       │
       ▼
┌─ Design subagents (LLM) ─────────────────────────────────┐
│  1. Requirements      ← request text only                 │
│  2. API Design        ← requirements only                  │
│  3. Data Mapping      ← requirements + payload            │
│  4. Validation Advisor← mapping + payload (policy only)   │
└──────────────────────────────────────────────────────────┘
       │
Form Payload
       ▼
┌─ Integration tools (deterministic code) ──────────────────┐
│  5. validate_lead / execute_integration_pipeline          │
└──────────────────────────────────────────────────────────┘
       │
       ▼
┌─ Review subagents (LLM) ──────────────────────────────────┐
│  6. Automation Review ← curated design + execution summary  │
│  7. Final Report      ← business summary for stakeholders │
└──────────────────────────────────────────────────────────┘
```

## Orchestrator tool registry (Phase 4)

The main agent (`integrationOrchestrator.ts`) registers **two kinds of tools**:

| Type | Examples | Mechanism |
|------|----------|-----------|
| **Subagents** | `analyze_requirements`, `review_automation` | `agent.asTool()` — LLM specialists |
| **Integration tools** | `validate_lead`, `execute_integration_pipeline` | `tool()` — deterministic code |

The CLI uses **code-driven** step order (`workflowSteps.ts` + `runSubagentPipeline.ts`) for reliability. The orchestrator is ready for **LLM-driven** delegation when you call it with `run(integrationOrchestrator, ...)`.

## Subagent vs tool (validation example)

| | Validation **Advisor** subagent | `validate_lead` **tool** |
|---|--------------------------------|--------------------------|
| Job | Design validation policy + error messages | Execute checks on payload |
| When | Before go-live design review | During integration run |

## Setup

```bash
npm install
cp .env.example .env
```

## Run full workflow (mock)

```powershell
$env:MOCK_LLM="true"; npm start
```

Writes `output/report.md` including automation review findings.

Invalid payload (blocked status):

```powershell
$env:MOCK_LLM="true"; npm start -- --payload examples/sample-form-payload-invalid.json
```

## Run tools only

```powershell
npm run tools
npm run test:tools
```

## Project structure

```
src/
├── orchestrator/
│   ├── integrationOrchestrator.ts   # Subagents + integration tools
│   ├── runSubagentPipeline.ts       # Code-driven pipeline
│   ├── contextBuilder.ts            # Scoped context per subagent
│   └── workflowSteps.ts             # Explicit step order
├── agents/                          # 6 subagents
├── tools/
│   ├── integrationTools.ts          # SDK tools for orchestrator LLM
│   └── runIntegrationPipeline.ts    # Deterministic execution
```

## Suggested improvements (post Phase 4)

- Run orchestrator in LLM-only mode via `run(integrationOrchestrator, prompt)`
- Human-in-the-loop pause when automation review returns `hold`
- Real Zoho CRM sandbox behind `crmSimulator` interface
