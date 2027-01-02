# Implementation record

- Angular ESLint rejects plain HTML tables in external and inline Angular templates. The workflow, task, employee, ledger, voucher processing and analytics tables use Angular Material.
- Angular ESLint checks TypeScript and inline and external templates under `src`. Stylelint checks CSS and SCSS there. Both use recommended presets. Lint runs once before `npm start`, `npm run watch`, `npm run build` and the PowerShell launcher's server startup. Direct Angular CLI commands bypass these checks.
- ESLint restricts direct Dexie imports under `src` to repositories, spec files and the test database helper. Spectral checks [OpenAPI entry points](../standards/README.md#verification) using the recommended OAS rules plus errors for missing versions, operation IDs and success responses. No OpenAPI exports currently exist.
- [Finance workflow overview](workflow.md) covers navigation, listings, Claims and Revenue.
- [Restart-App.ps1](../../Restart-App.ps1) starts the Angular development server on port 4200 by default. It stops an existing listener only if its command line identifies this project's Angular CLI running `serve`.
  On Windows x64 it installs dependencies, including Node 22.24.0, in a per-checkout folder under `%LOCALAPPDATA%\FinanceModule`. It reuses the installation until the lockfile changes. Directory junctions point to the original `src` and `public` folders. The system Node installation stays unchanged.
- [Finance Ledger](finance-ledger.md) covers claim selection, voucher creation, recovery and settlement.
- [Voucher Processing](payment-processing.md) covers the Check Run wizard, vouchers, simulated disbursements and void history.

## Optional reviewer preview

When you need a shareable offline copy, open PowerShell in the project folder. If dependencies are missing there, run `npm ci` first. Then run these commands in order, continuing only if the build succeeds.

```powershell
npm run build
node preview.mjs
```

The second command creates or replaces `Finance-Workflow.html` in the project folder. Open it offline to check it before sharing. Git ignores this file, and routine builds leave it unchanged.
