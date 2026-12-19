# Contributing to Nodics

Before changing code, read `AGENTS.md` from root-to-leaf and then the nearest
module `README.md`, `AGENTS.md`, and contract files under `nodics.foundation/modules/nSetup/llm`.

## Partner and maintainer authority

The [customer project contract](../nodics.foundation/modules/nSetup/llm/contracts/customer-project-mode-contract.md)
applies to every partner implementation. Partners write only to customer-owned
repositories and submit reusable framework or accelerator proposals through the
separate Nodics contribution/request channel agreed for their engagement.
Nodics owns review, generalization, implementation and release. This contributing
guide does not grant a partner write access to `nodics.ai` or permission to patch
installed framework source. Framework changes require an authorized Nodics
maintainer scope.

## Pre-implementation readiness

Every change must answer:

1. Which module owns this behavior?
2. Is this configuration-only, customization, extension, or new framework code?
3. Which public API, service, data, documentation, and test contracts are
   affected?
4. What is the smallest safe validation that proves the change?

## Coding expectations

- Keep exports customizable where practical.
- Require reusable property definitions, defaults and standard implementation
  wiring in their implementing framework modules. Customer layers contain only
  actual choices and overrides. Apply the nSetup
  [mandatory default ownership gate](../nodics.foundation/modules/nSetup/llm/contracts/customer-config-classification-contract.md#mandatory-default-ownership-gate),
  including source fallbacks, generators and mixed mechanism/selection objects.
- Do not put status definitions, error codes, APIs, schemas, docs, or runtime
  properties in the wrong folder merely because it is convenient.
- Keep the root `package.json` focused on repository-level commands.

## Required checks

Run the relevant focused tests first. Before release or handoff, refresh AI
context with `npm run llm:generate` when contracts or module metadata changed,
then run the configured validation gates such as syntax, copyright,
documentation governance, ownership governance, AI validation, and runtime
acceptance checks.

## Authoring data before the first production release

Keep the latest reviewed Init, Core and Sample data for each dataset in its owning module's existing `init-v001`, `core-v001` or `sample-v001` folder. Set each active section’s manifest version to `0.0.0`. Keep the latest reviewed content together in that section, including required relationships and assets. The folder is the source location and the manifest identifies the release. Apply the same convention to current documentation in `docs-v001`. Independent datasets, destinations and approval scopes keep their own sections.

Update exact prerequisite versions and checksums together with the consumers that select them. Preserve historical receipts, reviewed setup revisions and the sources required to reproduce them outside the shipping data. Source consolidation does not change business record versions or grant authority to reimport, downgrade or publish.

A folder suffix, business record version, Workflow graph version or reviewed setup revision cannot select a data release. Use the exact section version and checksum observed during planning. An existing receipt identifies its original bytes even during pre-release development.

This is a temporary convention for authors of Framework, accelerator and customer data. After Nodics first ships to partners or the community, freeze the released data and author subsequent changes in sequential releases. Importers and exporters continue to follow the selected owner definitions.
