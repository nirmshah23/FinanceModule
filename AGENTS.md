# Finance Management

Build an Angular-only, interactive mockup of the Finance Management module for a risk-bearing payer in US healthcare. The goal is to let reviewers explore financial workflows using fictional data.

## Mandatory development philosophy

Follow [Spec-Contract-Test Driven Development (SCTDD)](docs/standards/sctdd.md) for every change. Triage before coding, deliver one small end-to-end slice at a time and skip a gate only when its trigger is absent. Escalate and re-triage immediately if scope expands.

## Before making changes

1. Read the [project standards](docs/standards/README.md) and any relevant rules linked there.
2. Check the [implementation record](docs/implementation/README.md) for existing behavior and limitations. Verify it against the code before changing a workflow.
3. Consult the [project skill index](.agents/skills/README.md) for available skills and read the ones relevant to your task. Use both Angular skills for Angular Material screens.

## Documentation responsibilities

- Record project-specific rules and working instructions in [docs/standards](docs/standards/README.md).
- Record delivered behavior in [docs/implementation](docs/implementation/README.md). Update the relevant entry in the same change as the feature or fix. Keep proposals and pending requirements out of the implementation record.
- Link new documents from their directory's README. Keep this file focused on project scope and navigation.
