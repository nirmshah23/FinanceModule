# Implementation record

- [Finance workflow overview](workflow.md) covers navigation, listings, Claims Payments and Capitation Revenue.
- [Restart-App.ps1](../../Restart-App.ps1) starts the Angular development server on port 4200 by default. It stops an existing listener only if its command line identifies this project's Angular CLI running `serve`.
  On Windows x64 it installs dependencies, including Node 22.24.0, in a per-checkout folder under `%LOCALAPPDATA%\FinanceModule`. It reuses the installation until the lockfile changes. Directory junctions point to the original `src` and `public` folders. The system Node installation stays unchanged.
- [Payment Processing](payment-processing.md) covers invoices, simulated disbursements and void history.
