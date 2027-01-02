# Project standards

This directory holds project-specific development rules and instructions. Add links here as more detailed standards are introduced.

Follow [Spec-Contract-Test Driven Development](sctdd.md) for every change.

## Application scope

- Target Angular 22, Angular Material 22 and Angular CDK 22. Keep Material and CDK on matching versions.
- Run the mockup entirely in the browser. Simulate data access and workflow actions locally. Keep backend services, live payer integrations and real transactions outside the mockup.
- Use synthetic data only. Never include real member, patient, claim or payment information.

## Supported viewports

Design and test all portal screens for a minimum landscape viewport of **1024 CSS pixels wide by 768 CSS pixels high** (the project?s iPad mini landscape target) and larger desktop viewports. Phone widths and tablet portrait layouts are outside the support scope.

## Finance workflows

- Use Angular Material tables (`mat-table`) for all tabular listings.
- Follow the [Workflow dashboard UI standards](workflow-dashboard.md) when designing or extending a dashboard on the Workflow screen.
- Assign employees only to tasks.
- Use US English, USD and unambiguous reporting periods. Label service periods and payment dates separately when both appear.
- Derive totals and variances from the underlying mock records. Use integer cents for dollar arithmetic and document any rounding or sign conventions.
- Label simulated actions clearly. Document illustrative business assumptions so reviewers can distinguish them from confirmed payer rules.

## Verification

Run `npm run lint` to check Angular source, styles and OpenAPI exports. Use `npm run build` for production verification.

Place each generated OpenAPI 3.0 or 3.1 entry point under `src/` in its own directory as `openapi.yaml`, `openapi.yml` or `openapi.json`. Run `npm run lint:openapi` for Spectral alone. Give every operation a unique operation ID and a success response. Keep fragments under other names.

On Windows x64, run `.\Restart-App.ps1` from the project folder in PowerShell. Node 22.20.0 with npm is sufficient. Allow time for npm to download dependencies on the first run. Use `-Port 4300` to target a different port. Press Ctrl+C to stop the server.

Run `npm test -- --watch=false` with Google Chrome installed to run the browser layout checks and Angular unit suite. Use `npm run test:layout` for the browser checks alone. Playwright starts its own local development server on port 4317.

Run relevant tests and the build when available. For changed screens, check keyboard navigation, empty results and consistency between detail rows and totals. Report any checks that could not run.

## Data architecture

- Follow the [browser data architecture](data-architecture.md) for JSON seeds, IndexedDB, repositories and reset behavior.
- Follow the [Angular service architecture](angular-service-architecture.md) for domain contracts, UI state, pure business logic and dependency injection.
