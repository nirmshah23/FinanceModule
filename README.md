# Finance Management

Open Finance-Workflow.html in a browser for the standalone preview.

On Windows x64 with Node 22.20.0 and npm, run `.\Restart-App.ps1` in PowerShell and open http://localhost:4200. The script installs its own Node and Angular CLI on first use. See the [development instructions](docs/standards/README.md#verification).

See [workflow behavior and verification](docs/implementation/workflow.md) and [project standards](docs/standards/README.md).

To regenerate the offline preview from the project folder, run `npm ci`, `npm run build` and `node preview.mjs`. Outside Windows x64, use a system Node version supported by Angular 22.
