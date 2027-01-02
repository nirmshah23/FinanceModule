# Spec-Contract-Test Driven Development (SCTDD)

Before coding, classify the smallest independently verifiable flow. Never specify, design or scaffold a whole multi-feature module upfront. Run only triggered gates. Escalate scope expansion immediately and repeat triage. Follow active [domain skills](../../.agents/skills/README.md) for standards, framework idioms and tooling commands, alongside [project rules](README.md).

| Change | Gate sequence |
| --- | --- |
| New full-stack feature or external contract change | 1 → 2 → 3 → 4 |
| Internal logic, domain model or bug fix with unchanged contract | 1 → 3 provider → 4 |
| Consumer or client state with existing contract | 1 → 3 consumer → 4 |
| Pure refactoring with unchanged behavior and contract | 3 refactor under green tests → 4 |

## Gate 1. Specification

For new behavior, changed business rules or ambiguous bugs, record inputs, outputs, state transitions, business rules and validation before schemas or code. Include a failure matrix with one row per failure covering trigger, expected error or status, resulting state and recovery. Reuse an existing specification when it already defines the flow.

## Gate 2. Typed contract

For every external interface, boundary payload or status/error code change, define strict boundary DTOs and stub interface signatures first. Export the machine-readable specification exclusively from those DTOs. Regenerate consumer types, validators or client bindings directly from that export. Never hand-write consumer contract types or hardcode unverified endpoints or channels.

Separate boundary DTOs, domain models and persistence models. Use explicit mappers for intentional differences including versioning, redaction, aggregation and upstream translation. Never force field parity. For unintended drift, revisit gates 1 and 2, regenerate and then adapt both sides. Never patch around a mismatch.

## Gate 3. Execution

- **Provider** — First demonstrate failing contract and integration tests for the boundary and failing unit tests for rules and mapping. Implement the minimum to pass, then remove duplication and refactor under green tests. Always reproduce bugs with failing tests before fixing them. Business logic and mapper changes also require failing tests first.
- **Consumer** — Build against generated artifacts for external contracts. Add or update E2E acceptance tests for the specified flows and failures.
- **Refactor** — Establish a passing baseline and keep tests green throughout.

Keep calculations, core rules and authoritative state transitions in the backend domain layer. In this browser-only mockup the [domain services and pure functions](angular-service-architecture.md) simulate that provider locally. Keep enforcement out of presentation code. Internal Angular injection contracts alone do not introduce an external API.

## Gate 4. Verification

For each affected layer, verify clean static type checks and lint, then run applicable unit, mapper, contract, integration and E2E suites. For external boundaries regenerate and compare DTO exports and consumer artifacts for zero drift. Lint alone cannot prove this. Follow [verification instructions](README.md#verification) and report missing or failed checks.
