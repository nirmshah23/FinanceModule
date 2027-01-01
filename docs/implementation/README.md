# Implementation record

- Angular ESLint rejects plain HTML tables in external and inline Angular templates. The workflow, task, employee, ledger, voucher processing and analytics tables use Angular Material.
- Angular ESLint checks TypeScript and inline and external templates under `src`. Stylelint checks CSS and SCSS there. Both use recommended presets. Lint runs once before `npm start`, `npm run watch`, `npm run build` and the PowerShell launcher's server startup. Direct Angular CLI commands bypass these checks.
- [Finance workflow overview](workflow.md) covers navigation, listings, Claims and Revenue.
- [Restart-App.ps1](../../Restart-App.ps1) starts the Angular development server on port 4200 by default. It stops an existing listener only if its command line identifies this project's Angular CLI running `serve`.
  On Windows x64 it installs dependencies, including Node 22.24.0, in a per-checkout folder under `%LOCALAPPDATA%\FinanceModule`. It reuses the installation until the lockfile changes. Directory junctions point to the original `src` and `public` folders. The system Node installation stays unchanged.
- [Finance Ledger](finance-ledger.md) covers claim selection, voucher creation, recovery and settlement.
- [Voucher Processing](payment-processing.md) covers vouchers, simulated disbursements and void history.
