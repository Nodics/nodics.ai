# installer

`installer` is the platform runtime module for installed Nodics workspaces. It
owns Application Builder planning and the optional reversible Local build
used by Axis.

The separate `nodics.installer` repository remains the public first-machine
bootstrap package. Beginners still use that repository through:

```bash
npx github:Nodics/nodics.installer
```

## Scope Contract

The current API scope is frozen in
[llm/contracts/installer-api-scope-contract.md](llm/contracts/installer-api-scope-contract.md).
Do not implement APIs outside that contract without updating the action ledger
first.

Detailed module documentation is maintained in
[../../../nodics.platform/modules/installer/data/docs-v001/records/documentation/installerDocumentationRelease007ComponentData.js](data/docs-v001/records/documentation/installerDocumentationRelease007ComponentData.js).

## Responsibilities

- Publish client-safe BackOffice capability metadata for Axis discovery.
- Publish a bounded operation catalog for installed-runtime setup operations.
- Expose read-only APIs for discovery, workspace status, inventory,
  preflight, setup planning, and redacted evidence reads.
- Protect `nodics.ai` and `nodics.axis` as vendor-owned repositories in
  customer workspaces.

## Explicit Exclusions

- No replacement for the standalone `nodics.installer` repository.
- No frontend source or Axis browser implementation.
- No shell execution from runtime in this first slice.
- No npm or `npx` package identity changes.
- No new business descriptor such as `nodics.solution.json`.
- No Application Builder authority based on `nodics.project.json`.

## Current API Shape

The default operations are read-only:

- `GET /nodics/installer/v0/info`
- `GET /nodics/installer/v0/operations`
- `POST /nodics/installer/v0/workspace/status`
- `POST /nodics/installer/v0/workspace/inventory`
- `POST /nodics/installer/v0/workspace/preflight`
- `POST /nodics/installer/v0/setup/plan`
- `POST /nodics/installer/v0/evidence/read`

The separately selected Local workflow exposes
`POST /nodics/installer/v0/builds/{prepare|generate|read|rollback}`. It reviews
and generates a real nTooling project, then reverses only the unchanged output.
For read-only Local planning, Installer derives the workspace from the
selected project root. An explicit workspace allowlist overrides that default.

Operators select generation at launch using `NODICS_BUILDER_EXECUTION_ENABLED`,
a trusted `NODICS_BUILDER_EXPERIENCE_ROOT`, and a comma-separated list of
`NODICS_BUILDER_ALLOWED_PRESETS` from the project catalogue. The earlier Local
checkout variable remains a fallback. Use `NODICS_BUILDER_FRONTEND_CODE` when
the checkout contains multiple storefronts. The existing generation permission
and confirmed plan still govern execution.

The runtime stores receipts and audit transitions in its private temporary
directory. Build results carry the generation-only qualification.

Mutating operations such as repair, backup, rollback, update-vendors, start, or
initialize should require explicit permissions, environment allowlists,
idempotency controls, bounded command execution, audit records, and sanitized
evidence.

Route-category defaults belong to this capability; deployments supply only intentional overrides.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

## Read-only qualification

Read-only qualification: nRouter owns the module/API prefix; installer route keys are relative, while the public operation catalogue retains canonical API routes. Runtime permissions use the existing secured-request authority and verified human Profile claims, including its restricted Platform full-access semantics. Never restore a parallel exact-permission or request-body grant authority. Installer failures have stable client-safe HTTP/error outcomes, never HTTP200 SUC with FAILED status or raw filesystem messages. Defaults and planning presentation belong to installer/config/properties.js. Workspace admission uses the initialized Local project root or explicit layered overrides. Requests never authorize their own roots. Resolve symlinks before containment and bound evidence before reading; redact incomplete private-key prefixes. Preflight observes loopback TCP reachability without binding or shell commands; REFUSED is an observation, not a future availability certificate. Axis consumes the owner-qualified native planning descriptor and copy. Form, actor, scope and owner changes retire results. A dry-run plan is not execution, deployment qualification or a rollback receipt. The scoped Local build is governed separately; general repair and lifecycle writers remain reserved.

Regression: `npm test` covers route composition, authorization, containment,
bounded evidence, observed ports, and Local generation and reversal against
the exact retained output.

## Planning choices

With no customer declaration the planner uses the installed group templates.
The CLI catalogue defaults to Commerce. The accelerator planner requires a
nonempty supported domain and therefore offers Apparel. Explicit customer
presets limit the choices to matching compositions. A sole eligible choice
supplies the planning default.
Choose explicitly when multiple domains are available. A deployment can
narrow the list. Planning does not enable local builds or relax the separate
workspace, build permission and allowed-preset checks.
