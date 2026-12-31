---
name: project-documentation
description: Maintain concise, modular, current documentation under docs/. Use when writing, reviewing, reorganizing or reconciling documentation, and whenever a change affects documented behavior, technical details or project rules.
---

# Project documentation

Keep `docs/` focused on the project's current state. Put active rules and working instructions in `docs/standards/`. Put verified behavior, limitations and technical details in `docs/implementation/`.

## Review and reconcile

1. Read both directory indexes and the affected pages. Search all of `docs/` for related terms, alternate names and references. Check for repetition, ambiguity and contradictions within each file and across files.
2. Trace disputed declarations through the current code. Check relevant routes, components, services, configuration and tests. Use the active implementation to determine what users can actually do. An unused source file alone does not establish that a feature is available.
3. Resolve discrepancies wherever the evidence is clear. Distinguish an active standard from observed behavior. If the code violates a rule, describe the behavior accurately and flag the mismatch without silently changing the rule.
4. If evidence is missing or inconclusive, ask the user how to resolve the specific issue. Cite the conflicting passages, summarize what the code establishes and identify the decision needed. Leave disputed content intact until clarified and continue independent edits.

## Edit and verify

- Give each topic one authoritative home. Remove repetition within pages and replace duplicate explanations elsewhere with links. Preserve unique, current details when merging.
- Create, edit, move, rename, split, merge or delete files and folders under `docs/` as needed. Separate unrelated topics and combine fragments that are easier to use together.
- Remove retired features, workflows and obsolete technical details, including stale examples, screenshots and references. Omit change histories, archives and speculative plans.
- Update directory indexes and incoming links after reorganizing. Check that links and anchors resolve, then search again for obsolete names, duplicated guidance and conflicting claims. Verify the revised implementation documentation against the code.
