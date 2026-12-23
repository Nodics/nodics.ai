# Nodics WCMS Agent Contract

## Inheritance

- Follow the repository AGENTS contract: `../AGENTS.md`.
- Follow global AI/development guidance:
  `../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.
- If a child module has its own `AGENTS.md`, follow that file for changes
  inside the child module.

## Module Work Rules

- `nodics.wcms` extends `nodics.foundation` directly; do not depend on `nodics.platform`
  for content schemas, publication, delivery, or authoring workflows.
- Keep Platform BackOffice as the control plane. WCMS owns content-management
  data, routes, pages, templates, slots, renderer mappings, delivery, and
  publication behavior.
- Axis product documentation and Axis-specific backend-importable data belong
  to the backend `axis` module under `nodics.platform`. WCMS remains the CMS
  schema, persistence, validation, delivery, publication, and authoring
  authority for those records after governed import.
- Generic WCMS baseline content belongs here only when it describes or
  bootstraps WCMS-owned capability rather than Axis product experience.
- Do not hardcode project, server, tenant, or customer behavior into reusable
  WCMS modules. Use layered configuration and project overrides.


Workflow derives CMS publication approval discovery from the selected Staged
bridge and verified CMS Init data. Do not restore a WCMS group reference.
For distinct overrides use `data.dataReleases.contributions` with keyed module
identities and explicit section replacement. Do not
restore role profiles, duplicate source owners, alter manifest activation policy,
or install definitions from configuration. Qualify actual owner/publication
admission and preserve unselected sources. See the local release composition contract.

Identical standard receiver section lists delegate to their implementing source
modules through existing nConfig references. Keep this group’s actual bounded
composition selections; do not copy a complete owner default or broaden a
receiver to all installed sections. Preserve atomic replacement, EXPLICIT policy
and separate receiver admission. See the nImport receiver contribution contract.
