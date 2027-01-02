# Browser data architecture

Apply this standard to every Finance Management workflow. Keep the [project standards](README.md) for synthetic data, financial calculations and verification in force.

## Responsibilities

- Keep fictional starting records in public/data as one JSON file per domain or collection. Treat every file as public. Bundle seeds at build time for offline use. Never write browser changes back to these files.
- Put shared TypeScript interfaces in src/app/core/models. Use stable unique IDs, explicit foreign keys and camelCase fields. Keep display labels independent of identity. Validate IDs, references, allowed values and numeric ranges before committing data. Use ISO dates and explicit units such as amountCents for integer USD cents. Document rounding at the point of calculation.
- Keep Dexie and IndexedDB calls in src/app/core/repositories. Provide typed asynchronous operations that return domain data. Keep storage objects out of component APIs so Angular dependency injection can replace a repository with an API implementation later.
- Put workflow services in `src/app/core/services`. Follow the [Angular service architecture](angular-service-architecture.md) to separate domain operations from UI state. Components call services, render results and may keep transient UI state local.
- Compute current summaries, exports and drill-downs from the same records. Keep historical observations distinct from current data. Describe synthetic history and sign conventions in the implementation record.

## Persistence and recovery

Use IndexedDB through Dexie for mutable records and workflow edits. Keep data local to the browser profile and origin. Do not depend on synchronization between devices or on storage surviving browser data removal.

Initialize missing datasets once in a transaction with a dataset version marker. An empty collection can be valid. Never silently replace existing edits on startup. Version schema changes separately with Dexie migrations. When changing seed content, increment its dataset version and provide a migration or an explicit reset path. Keep read-only reference data bundled when it needs no edits.

Use transactions for related writes. Make storage failures visible and clearly label any temporary fallback. Require confirmation before resetting. Restore the seeded records and remove associated local edits atomically without clearing unrelated browser data.

## Verification

Test first load, repeat load, changed records, totals, invalid inputs and reset. Check that simulated activity survives reload and historical comparisons stay stable.

Generate and verify the [offline preview](../implementation/README.md#optional-reviewer-preview) only when requested for sharing. Keep generated HTML out of version control.
